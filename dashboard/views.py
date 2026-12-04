from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.views.decorators.cache import never_cache


@login_required(login_url='/login/')
@never_cache
def dashboard_home(request):
    return render(request, 'dashboard/index.html')


@login_required(login_url='/login/')
@never_cache
def profile_page(request):
    return render(request, 'dashboard/profile.html')