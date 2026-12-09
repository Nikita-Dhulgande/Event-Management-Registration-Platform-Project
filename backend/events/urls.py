from django.urls import path
from . import views

urlpatterns = [
    path('dashboard/', views.DashboardView.as_view()),
    path('', views.EventListCreateView.as_view()),
    path('<int:pk>/', views.EventDetailView.as_view()),
    path('<int:pk>/publish/', views.publish_event),
    path('public/<slug:slug>/', views.PublicEventView.as_view()),

    # Landing page
    path('<int:event_pk>/landing/', views.LandingPageView.as_view()),
    path('<int:event_pk>/landing/sections/', views.LandingSectionListCreateView.as_view()),
    path('<int:event_pk>/landing/sections/<int:pk>/', views.LandingSectionDetailView.as_view()),
    path('<int:event_pk>/landing/sections/reorder/', views.reorder_sections),

    # Ticket categories
    path('<int:event_pk>/tickets/', views.TicketCategoryListCreateView.as_view()),
    path('<int:event_pk>/tickets/<int:pk>/', views.TicketCategoryDetailView.as_view()),

    # Form fields
    path('<int:event_pk>/fields/', views.FormFieldListCreateView.as_view()),
    path('<int:event_pk>/fields/<int:pk>/', views.FormFieldDetailView.as_view()),
    path('<int:event_pk>/fields/reorder/', views.reorder_fields),
]
