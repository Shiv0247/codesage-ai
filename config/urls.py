from django.contrib import admin
from django.urls import path, include

from accounts.views import (
    login_page,
    CustomTokenObtainPairView,
    logout_user
)

from rest_framework_simplejwt.views import TokenRefreshView


urlpatterns = [

    # Django Admin
    path('admin/', admin.site.urls),

    # Login Page
    path('login/', login_page, name='login'),

    # User Registration
    path('api/auth/', include('accounts.urls')),

    # JWT Login
    path(
        'api/auth/token/',
        CustomTokenObtainPairView.as_view(),
        name='token_obtain_pair'
    ),

    # JWT Token Refresh
    path(
        'api/auth/token/refresh/',
        TokenRefreshView.as_view(),
        name='token_refresh'
    ),

    # Logout
    path(
        'api/auth/logout/',
        logout_user,
        name='logout'
    ),

    # Code Review APIs
    path('api/reviews/', include('reviews.urls')),

    # Dashboard
    path('', include('dashboard.urls')),
]