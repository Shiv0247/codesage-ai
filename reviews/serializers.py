
from rest_framework import serializers

from .models import (
    CodeReview,
    ReviewFinding,
    ReviewSummary,
    ReviewSuggestion
)


# ==========================================
# REVIEW FINDING SERIALIZER
# ==========================================

class ReviewFindingSerializer(serializers.ModelSerializer):

    class Meta:
        model = ReviewFinding
        fields = "__all__"


# ==========================================
# REVIEW SUMMARY SERIALIZER
# ==========================================

class ReviewSummarySerializer(serializers.ModelSerializer):

    class Meta:
        model = ReviewSummary
        fields = "__all__"


# ==========================================
# REVIEW SUGGESTION SERIALIZER
# ==========================================

class ReviewSuggestionSerializer(serializers.ModelSerializer):

    class Meta:
        model = ReviewSuggestion
        fields = "__all__"


# ==========================================
# COMPLETE CODE REVIEW SERIALIZER
# ==========================================

class CodeReviewSerializer(serializers.ModelSerializer):

    findings = ReviewFindingSerializer(
        many=True,
        read_only=True
    )

    summary = ReviewSummarySerializer(
        read_only=True
    )

    suggestions = ReviewSuggestionSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = CodeReview

        fields = [
            "id",
            "title",
            "language",
            "source_code",
            "status",
            "created_at",
            "updated_at",
            "findings",
            "summary",
            "suggestions"
        ]

        read_only_fields = [
            "id",
            "status",
            "created_at",
            "updated_at"
        ]


# ==========================================
# CODE REVIEW HISTORY SERIALIZER
# ==========================================

class CodeReviewHistorySerializer(serializers.ModelSerializer):

    findings = ReviewFindingSerializer(
        many=True,
        read_only=True
    )

    findings_count = serializers.SerializerMethodField()

    quality_score = serializers.SerializerMethodField()

    class Meta:
        model = CodeReview

        fields = [
            "id",
            "title",
            "language",
            "status",
            "created_at",
            "updated_at",
            "findings",
            "findings_count",
            "quality_score"
        ]

    def get_findings_count(self, obj):

        return obj.findings.count()

    def get_quality_score(self, obj):

        try:
            return obj.summary.quality_score

        except ReviewSummary.DoesNotExist:
            return None
