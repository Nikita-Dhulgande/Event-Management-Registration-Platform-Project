from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Event, LandingPage, LandingSection, TicketCategory, FormField
from .serializers import (EventListSerializer, EventDetailSerializer, EventWriteSerializer,
                           LandingPageSerializer, LandingSectionSerializer,
                           TicketCategorySerializer, FormFieldSerializer)


class IsOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        event = obj if isinstance(obj, Event) else obj.event
        return event.organization == request.user


# ── Dashboard stats ──────────────────────────────────────────────────────────
class DashboardView(APIView):
    def get(self, request):
        org = request.user
        events = org.events.all()
        now = timezone.now()
        total = events.count()
        active = events.filter(status='published').count()
        from django.db.models import Count
        total_regs = events.aggregate(total=Count('registrations'))['total'] or 0
        upcoming = EventListSerializer(
            events.filter(status='published', date__gte=now.date()).order_by('date')[:5],
            many=True, context={'request': request}
        ).data
        past = EventListSerializer(
            events.filter(date__lt=now.date()).order_by('-date')[:5],
            many=True, context={'request': request}
        ).data
        from registrations.models import Registration
        recent_regs = Registration.objects.filter(
            event__organization=org
        ).select_related('event', 'ticket_category').order_by('-created_at')[:10]
        from registrations.serializers import RegistrationListSerializer
        return Response({
            'total_events': total,
            'active_events': active,
            'total_registrations': total_regs,
            'upcoming_events': upcoming,
            'past_events': past,
            'recent_registrations': RegistrationListSerializer(recent_regs, many=True).data,
        })


# ── Events CRUD ───────────────────────────────────────────────────────────────
class EventListCreateView(generics.ListCreateAPIView):
    def get_serializer_class(self):
        return EventWriteSerializer if self.request.method == 'POST' else EventListSerializer

    def get_queryset(self):
        return Event.objects.filter(organization=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        event = serializer.save(organization=self.request.user)
        LandingPage.objects.create(event=event, heading=event.name)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return EventWriteSerializer
        return EventDetailSerializer

    def get_queryset(self):
        return Event.objects.filter(organization=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return Response(EventDetailSerializer(instance, context={'request': request}).data)


@api_view(['POST'])
def publish_event(request, pk):
    event = get_object_or_404(Event, pk=pk, organization=request.user)
    action = request.data.get('action', 'publish')
    status_map = {'publish': 'published', 'unpublish': 'draft', 'close': 'closed'}
    event.status = status_map.get(action, event.status)
    event.save()
    return Response({'status': event.status})


# ── Public event (no auth) ────────────────────────────────────────────────────
class PublicEventView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        event = get_object_or_404(Event, slug=slug, status='published')
        return Response(EventDetailSerializer(event, context={'request': request}).data)


# ── Landing page ──────────────────────────────────────────────────────────────
class LandingPageView(generics.RetrieveUpdateAPIView):
    serializer_class = LandingPageSerializer

    def get_object(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        lp, _ = LandingPage.objects.get_or_create(event=event)
        return lp


class LandingSectionListCreateView(generics.ListCreateAPIView):
    serializer_class = LandingSectionSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.landing_page.sections.all()

    def perform_create(self, serializer):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        lp, _ = LandingPage.objects.get_or_create(event=event)
        serializer.save(landing_page=lp)


class LandingSectionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LandingSectionSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.landing_page.sections.all()


@api_view(['POST'])
def reorder_sections(request, event_pk):
    event = get_object_or_404(Event, pk=event_pk, organization=request.user)
    order = request.data.get('order', [])
    for idx, section_id in enumerate(order):
        LandingSection.objects.filter(pk=section_id, landing_page__event=event).update(order=idx)
    return Response({'ok': True})


# ── Ticket categories ─────────────────────────────────────────────────────────
class TicketCategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = TicketCategorySerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.ticket_categories.all()

    def perform_create(self, serializer):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        serializer.save(event=event)


class TicketCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TicketCategorySerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.ticket_categories.all()


# ── Form fields ───────────────────────────────────────────────────────────────
class FormFieldListCreateView(generics.ListCreateAPIView):
    serializer_class = FormFieldSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.form_fields.all()

    def perform_create(self, serializer):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        serializer.save(event=event)


class FormFieldDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FormFieldSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.form_fields.all()


@api_view(['POST'])
def reorder_fields(request, event_pk):
    event = get_object_or_404(Event, pk=event_pk, organization=request.user)
    order = request.data.get('order', [])
    for idx, field_id in enumerate(order):
        FormField.objects.filter(pk=field_id, event=event).update(order=idx)
    return Response({'ok': True})
