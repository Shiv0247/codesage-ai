from django.contrib import admin
from .models import (
    CodeReview,
    ReviewFinding,
    ReviewSummary,
    ReviewSuggestion,
    ReviewHistory
)

admin.site.register(CodeReview)
admin.site.register(ReviewFinding)
admin.site.register(ReviewSummary)
admin.site.register(ReviewSuggestion)
admin.site.register(ReviewHistory)