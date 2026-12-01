from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import SimpleRouter

from fleet import views

router = SimpleRouter()
router.register("machines", views.MachineViewSet)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/session/", views.session),
    path("api/login/", views.sign_in),
    path("api/logout/", views.sign_out),
    path("api/overview/", views.overview),
    path("api/telemetry/<slug:serial>/", views.telemetry),
    path("api/", include(router.urls)),
]
