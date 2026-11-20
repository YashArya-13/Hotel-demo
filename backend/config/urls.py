from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def backend_home(request):
    return JsonResponse({
        "status": "online",
        "hotel": "Mulberry Hotel - Ramnagar, Uttarakhand",
        "api": "/api/",
        "admin": "/admin/",
    })


urlpatterns = [
    path("", backend_home, name="backend-home"),
    path("admin/", admin.site.urls),
    path("api/", include("hotel.urls")),
]
