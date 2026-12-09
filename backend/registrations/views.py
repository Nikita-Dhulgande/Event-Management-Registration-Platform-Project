from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.conf import settings
import csv

from events.models import Event, TicketCategory
from .models import Registration
from .serializers import (RegistrationListSerializer, RegistrationDetailSerializer,
                           RegistrationCreateSerializer)
from .email_utils import send_confirmation_email


# ── Public registration (no auth) ─────────────────────────────────────────────
class PublicRegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, slug):
        event = get_object_or_404(Event, slug=slug, status='published')
        serializer = RegistrationCreateSerializer(data=request.data, context={'event': event})
        serializer.is_valid(raise_exception=True)
        reg = serializer.save()

        # Send confirmation email
        if reg.email:
            send_confirmation_email(reg, event)

        return Response(RegistrationDetailSerializer(reg).data, status=status.HTTP_201_CREATED)


# ── Org: view registrations for an event ─────────────────────────────────────
class EventRegistrationsView(generics.ListAPIView):
    serializer_class = RegistrationListSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        qs = event.registrations.all().order_by('-created_at')

        search = self.request.query_params.get('search')
        if search:
            from django.db.models import Q
            qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search) | Q(phone__icontains=search))

        ticket_id = self.request.query_params.get('ticket')
        if ticket_id:
            qs = qs.filter(ticket_category_id=ticket_id)

        date_from = self.request.query_params.get('date_from')
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)

        date_to = self.request.query_params.get('date_to')
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)

        return qs


class RegistrationDetailView(generics.RetrieveAPIView):
    serializer_class = RegistrationDetailSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs['event_pk'], organization=self.request.user)
        return event.registrations.all()


@api_view(['GET'])
def export_csv(request, event_pk):
    event = get_object_or_404(Event, pk=event_pk, organization=request.user)
    registrations = event.registrations.all().order_by('created_at')

    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="{event.slug}-registrations.csv"'

    writer = csv.writer(response)
    # Header
    fields = list(event.form_fields.values_list('label', flat=True))
    writer.writerow(['Registration ID', 'Name', 'Email', 'Phone', 'Ticket', 'Registered At'] + fields)

    for reg in registrations:
        row = [
            str(reg.registration_id), reg.name, reg.email, reg.phone,
            reg.ticket_category.name if reg.ticket_category else '',
            reg.created_at.strftime('%Y-%m-%d %H:%M'),
        ]
        for field_label in fields:
            row.append(reg.form_data.get(field_label, ''))
        writer.writerow(row)

    return response


class EventStatsView(APIView):
    def get(self, request, event_pk):
        event = get_object_or_404(Event, pk=event_pk, organization=request.user)
        total = event.registrations.count()
        by_ticket = []
        for tc in event.ticket_categories.all():
            by_ticket.append({
                'id': tc.id,
                'name': tc.name,
                'registered': tc.registered_count,
                'quantity': tc.quantity,
                'remaining': tc.remaining,
            })
        return Response({
            'total_registrations': total,
            'max_registrations': event.max_registrations,
            'by_ticket': by_ticket,
        })
