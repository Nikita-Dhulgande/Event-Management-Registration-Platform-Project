from django.urls import path
from . import views

urlpatterns = [
    path('public/<slug:slug>/', views.PublicRegisterView.as_view()),
    path('event/<int:event_pk>/', views.EventRegistrationsView.as_view()),
    path('event/<int:event_pk>/stats/', views.EventStatsView.as_view()),
    path('event/<int:event_pk>/export/', views.export_csv),
    path('event/<int:event_pk>/<int:pk>/', views.RegistrationDetailView.as_view()),
]
