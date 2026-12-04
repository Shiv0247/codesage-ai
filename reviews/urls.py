
from django.urls import path

from .views import (
    CodeReviewAPIView,
    CodeComplexityAPIView,
    CodeReviewHistoryAPIView,
    CodeReviewDetailAPIView,
    CodeReviewDeleteAPIView,
    CodeReviewPDFAPIView
)

urlpatterns = [
    path(
        "analyze/",
        CodeReviewAPIView.as_view(),
        name="code-review"
    ),
    path(
        "complexity/",
        CodeComplexityAPIView.as_view(),
        name="code-complexity"
    ),
    path(
        "history/",
        CodeReviewHistoryAPIView.as_view(),
        name="code-review-history"
    ),
    path(
        "<int:pk>/",
        CodeReviewDetailAPIView.as_view(),
        name="code-review-detail"
    ),
    path(
        "<int:pk>/delete/",
        CodeReviewDeleteAPIView.as_view(),
        name="code-review-delete"
    ),
    path(
        "<int:pk>/pdf/",
        CodeReviewPDFAPIView.as_view(),
        name="code-review-pdf"
    ),
]
