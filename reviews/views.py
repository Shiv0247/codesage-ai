from io import BytesIO
from django.http import HttpResponse
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Preformatted,
    KeepTogether
)

import logging

from .complexity import analyze_complexity

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import (
    CodeReview,
    ReviewFinding,
    ReviewSummary,
    ReviewSuggestion,
    ReviewHistory
)

from .serializers import (
    CodeReviewSerializer,
    CodeReviewHistorySerializer
)

from analyzer.static_analyzer import analyze_python
from analyzer.ai_analyzer import review_code


logger = logging.getLogger(__name__)


# ==========================================
# PDF REPORT DESIGN HELPERS
# ==========================================

def add_pdf_page_number(canvas, document):
    """Draw a header line and footer on every PDF page."""

    canvas.saveState()

    page_width, page_height = A4

    canvas.setStrokeColor(colors.HexColor("#2563eb"))
    canvas.setLineWidth(1)

    canvas.line(
        18 * mm,
        page_height - 15 * mm,
        page_width - 18 * mm,
        page_height - 15 * mm
    )

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))

    canvas.drawString(
        18 * mm,
        10 * mm,
        "CodeSage AI | Code Review Report"
    )

    canvas.drawRightString(
        page_width - 18 * mm,
        10 * mm,
        f"Page {document.page}"
    )

    canvas.restoreState()


def get_severity_color(severity):

    severity = (severity or "").lower()

    if severity == "high":
        return colors.HexColor("#dc2626")

    if severity == "medium":
        return colors.HexColor("#d97706")

    if severity == "low":
        return colors.HexColor("#16a34a")

    return colors.HexColor("#64748b")


# ==========================================
# AI CODE REVIEW API
# ==========================================

class CodeReviewAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        title = request.data.get("title", "Untitled Review")
        language = request.data.get("language", "python")
        source_code = request.data.get("source_code", "")

        if not isinstance(title, str) or not title.strip():
            return Response(
                {"error": "A valid title is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if language != "python":
            return Response(
                {"error": "Currently only Python is supported."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(source_code, str) or not source_code.strip():
            return Response(
                {"error": "Source code is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(source_code) > 20000:
            return Response(
                {"error": "Source code exceeds 20,000 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        review = CodeReview.objects.create(
            user=request.user,
            title=title.strip(),
            language=language,
            source_code=source_code,
            status="processing"
        )

        try:

            static_findings = analyze_python(source_code)

            ai_result = review_code(
                source_code=source_code,
                language=language,
                static_findings=static_findings
            )

            with transaction.atomic():

                for finding in ai_result["findings"]:

                    ReviewFinding.objects.create(
                        review=review,
                        category=finding["category"],
                        severity=finding["severity"],
                        line_number=finding.get("line_number"),
                        description=finding["description"],
                        suggestion=finding["suggestion"]
                    )

                ReviewSummary.objects.create(
                    review=review,
                    overview=ai_result["overview"],
                    quality_score=ai_result["quality_score"],
                    key_points=ai_result["key_points"]
                )

                for suggestion in ai_result["suggestions"]:

                    ReviewSuggestion.objects.create(
                        review=review,
                        original_code=suggestion["original_code"],
                        improved_code=suggestion["improved_code"],
                        explanation=suggestion["explanation"]
                    )

                ReviewHistory.objects.create(
                    review=review,
                    action="AI_REVIEW_COMPLETED",
                    details={
                        "quality_score": ai_result["quality_score"],
                        "finding_count": len(ai_result["findings"])
                    }
                )

                review.status = "completed"

                review.save(
                    update_fields=["status", "updated_at"]
                )

            return Response(
                CodeReviewSerializer(review).data,
                status=status.HTTP_201_CREATED
            )

        except Exception as error:

            logger.exception(
                "Code review failed for review ID: %s",
                review.id
            )

            review.status = "failed"

            review.save(
                update_fields=["status", "updated_at"]
            )

            return Response(
                {
                    "error": "Code review failed.",
                    "details": str(error)
                },
                status=status.HTTP_502_BAD_GATEWAY
            )


# ==========================================
# CODE COMPLEXITY ANALYSIS API
# ==========================================

class CodeComplexityAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        source_code = request.data.get("source_code", "")
        language = request.data.get("language", "python")

        if language != "python":
            return Response(
                {"error": "Currently only Python is supported."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(source_code, str) or not source_code.strip():
            return Response(
                {"error": "Source code is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(source_code) > 20000:
            return Response(
                {"error": "Source code exceeds 20,000 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            result = analyze_complexity(source_code)

            if not result.get("success"):
                return Response(
                    {
                        "error": "Invalid Python syntax.",
                        "details": result.get("error")
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            return Response(
                {
                    "message": "Complexity analysis completed successfully.",
                    "analysis": result
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception("Code complexity analysis failed.")

            return Response(
                {
                    "error": "Complexity analysis failed. Check server logs."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ==========================================
# CODE REVIEW HISTORY API
# ==========================================

class CodeReviewHistoryAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        reviews = CodeReview.objects.filter(
            user=request.user
        ).select_related(
            "summary"
        ).prefetch_related(
            "findings"
        ).order_by("-created_at")

        serializer = CodeReviewHistorySerializer(
            reviews,
            many=True
        )

        return Response(
            {
                "count": reviews.count(),
                "results": serializer.data
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# CODE REVIEW DETAIL API
# ==========================================

class CodeReviewDetailAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        review = get_object_or_404(
            CodeReview.objects.select_related(
                "summary"
            ).prefetch_related(
                "findings",
                "suggestions"
            ),
            pk=pk,
            user=request.user
        )

        serializer = CodeReviewSerializer(review)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# ==========================================
# DELETE CODE REVIEW API
# ==========================================

class CodeReviewDeleteAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):

        review = get_object_or_404(
            CodeReview,
            pk=pk,
            user=request.user
        )

        review.delete()

        return Response(
            {
                "message": "Code review deleted successfully."
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# DOWNLOAD CODE REVIEW REPORT AS PDF
# ==========================================

class CodeReviewPDFAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        review = get_object_or_404(
            CodeReview.objects.select_related(
                "summary"
            ).prefetch_related(
                "findings",
                "suggestions"
            ),
            pk=pk,
            user=request.user
        )

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=22 * mm,
            bottomMargin=18 * mm
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Title"],
            alignment=TA_CENTER,
            fontSize=20,
            leading=25,
            textColor=colors.HexColor("#1d4ed8"),
            spaceAfter=18
        )

        heading_style = ParagraphStyle(
            "ReportHeading",
            parent=styles["Heading2"],
            fontSize=13,
            leading=17,
            textColor=colors.HexColor("#1d4ed8"),
            spaceBefore=14,
            spaceAfter=8
        )

        body_style = ParagraphStyle(
            "ReportBody",
            parent=styles["BodyText"],
            fontSize=9,
            leading=14,
            spaceAfter=5
        )

        code_style = ParagraphStyle(
            "ReportCode",
            parent=styles["Code"],
            fontName="Courier",
            fontSize=7,
            leading=9,
            backColor=colors.HexColor("#f1f5f9"),
            borderPadding=8
        )

        story = []

        # Report title
        story.append(
            Paragraph(
                "CodeSage AI<br/>Code Review Report",
                title_style
            )
        )

        # Review information
        info_data = [
            ["Review ID", str(review.id)],
            ["Review Title", escape(review.title)],
            ["Language", escape(review.language)],
            ["Status", escape(review.status.title())],
            [
                "Created",
                review.created_at.strftime("%d-%m-%Y %H:%M")
            ]
        ]

        info_table = Table(
            info_data,
            colWidths=[40 * mm, 125 * mm]
        )

        info_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (0, -1),
                 colors.HexColor("#eaf0ff")),
                ("TEXTCOLOR", (0, 0), (0, -1),
                 colors.HexColor("#1e3a8a")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (1, 0), (1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.4,
                 colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7)
            ])
        )

        story.append(info_table)
        story.append(Spacer(1, 14))

        # Review summary
        story.append(
            Paragraph("1. Review Summary", heading_style)
        )

        if hasattr(review, "summary"):

            summary = review.summary

            score_color = (
                "#16a34a" if summary.quality_score >= 80
                else "#d97706" if summary.quality_score >= 60
                else "#dc2626"
            )

            score_table = Table(
                [[
                    Paragraph(
                        f'<b>QUALITY SCORE</b><br/>'
                        f'<font size="22" color="{score_color}">'
                        f'<b>{summary.quality_score}/100</b></font>',
                        body_style
                    )
                ]],
                colWidths=[165 * mm]
            )

            score_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, -1),
                     colors.HexColor("#f1f5f9")),
                    ("BOX", (0, 0), (-1, -1), 0.8,
                     colors.HexColor("#cbd5e1")),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("TOPPADDING", (0, 0), (-1, -1), 10),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 10)
                ])
            )

            story.append(score_table)
            story.append(Spacer(1, 8))

            story.append(
                Paragraph(
                    escape(summary.overview).replace("\n", "<br/>"),
                    body_style
                )
            )

            if summary.key_points:

                story.append(
                    Paragraph("<b>Key Points:</b>", body_style)
                )

                for point in summary.key_points:

                    story.append(
                        Paragraph(
                            f"&bull; {escape(str(point))}",
                            body_style
                        )
                    )

        else:

            story.append(
                Paragraph("No review summary available.", body_style)
            )

        # Findings
        story.append(
            Paragraph("2. Code Review Findings", heading_style)
        )

        findings = review.findings.all()

        if findings:

            for index, finding in enumerate(findings, start=1):

                severity_color = get_severity_color(
                    finding.severity
                ).hexval()

                finding_content = [
                    Paragraph(
                        f"<b>Finding {index}: "
                        f"{escape(finding.category)}</b>",
                        body_style
                    ),
                    Paragraph(
                        f'<b>Severity:</b> '
                        f'<font color="{severity_color}">'
                        f'<b>{escape(finding.severity.title())}</b></font>',
                        body_style
                    ),
                    Paragraph(
                        f"<b>Line:</b> "
                        f"{finding.line_number if finding.line_number else 'Not specified'}",
                        body_style
                    ),
                    Paragraph(
                        f"<b>Description:</b> "
                        f"{escape(finding.description)}",
                        body_style
                    ),
                    Paragraph(
                        f"<b>Suggestion:</b> "
                        f"{escape(finding.suggestion)}",
                        body_style
                    ),
                    Spacer(1, 8)
                ]

                story.append(
                    KeepTogether(finding_content)
                )

        else:

            story.append(
                Paragraph("No findings available.", body_style)
            )

        # Improvement suggestions
        story.append(
            Paragraph(
                "3. Code Improvement Suggestions",
                heading_style
            )
        )

        suggestions = review.suggestions.all()

        if suggestions:

            for index, suggestion in enumerate(suggestions, start=1):

                story.append(
                    Paragraph(
                        f"<b>Suggestion {index}</b>",
                        body_style
                    )
                )

                story.append(
                    Paragraph(
                        f"<b>Explanation:</b> "
                        f"{escape(suggestion.explanation)}",
                        body_style
                    )
                )

                story.append(
                    Paragraph("<b>Original Code:</b>", body_style)
                )

                story.append(
                    Preformatted(
                        suggestion.original_code,
                        code_style,
                        maxLineLength=95
                    )
                )

                story.append(
                    Paragraph("<b>Improved Code:</b>", body_style)
                )

                story.append(
                    Preformatted(
                        suggestion.improved_code,
                        code_style,
                        maxLineLength=95
                    )
                )

                story.append(Spacer(1, 10))

        else:

            story.append(
                Paragraph(
                    "No improvement suggestions available.",
                    body_style
                )
            )

        # Submitted source code
        story.append(
            Paragraph(
                "4. Submitted Source Code",
                heading_style
            )
        )

        story.append(
            Preformatted(
                review.source_code,
                code_style,
                maxLineLength=95
            )
        )

        # Build PDF with page headers and footers
        document.build(
            story,
            onFirstPage=add_pdf_page_number,
            onLaterPages=add_pdf_page_number
        )

        pdf = buffer.getvalue()
        buffer.close()

        response = HttpResponse(
            pdf,
            content_type="application/pdf"
        )

        response["Content-Disposition"] = (
            f'attachment; filename="codesage_review_{review.id}.pdf"'
        )

        return response