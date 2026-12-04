
from django.db import models
from django.conf import settings


class CodeReview(models.Model):

    LANGUAGE_CHOICES = [
        ("python", "Python"),
        ("java", "Java"),
        ("javascript", "JavaScript"),
        ("cpp", "C++"),
    ]

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("failed", "Failed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="code_reviews"
    )

    title = models.CharField(max_length=200)
    language = models.CharField(
        max_length=30,
        choices=LANGUAGE_CHOICES
    )
    source_code = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="draft"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class ReviewFinding(models.Model):

    review = models.ForeignKey(
        CodeReview,
        on_delete=models.CASCADE,
        related_name="findings"
    )

    category = models.CharField(max_length=30)
    severity = models.CharField(max_length=20)

    line_number = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    description = models.TextField()
    suggestion = models.TextField()

    def __str__(self):
        return f"{self.category} - {self.severity}"


class ReviewSummary(models.Model):

    review = models.OneToOneField(
        CodeReview,
        on_delete=models.CASCADE,
        related_name="summary"
    )

    overview = models.TextField()
    quality_score = models.PositiveSmallIntegerField(default=0)
    key_points = models.JSONField(default=list)


class ReviewSuggestion(models.Model):

    review = models.ForeignKey(
        CodeReview,
        on_delete=models.CASCADE,
        related_name="suggestions"
    )

    original_code = models.TextField()
    improved_code = models.TextField()
    explanation = models.TextField()


class ReviewHistory(models.Model):

    review = models.ForeignKey(
        CodeReview,
        on_delete=models.CASCADE,
        related_name="history"
    )

    action = models.CharField(max_length=100)
    details = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
