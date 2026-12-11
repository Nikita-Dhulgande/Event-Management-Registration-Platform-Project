from rest_framework import serializers
from .models import Registration
from events.models import Event, TicketCategory, FormField
from django.utils import timezone
from django.db import transaction
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
import re


class RegistrationListSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(source='event.name', read_only=True)
    ticket_name = serializers.CharField(source='ticket_category.name', read_only=True, default='')

    class Meta:
        model = Registration
        fields = ['id', 'registration_id', 'name', 'email', 'phone', 'event_name', 'ticket_name', 'created_at']


class RegistrationDetailSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(source='event.name', read_only=True)
    ticket_name = serializers.CharField(source='ticket_category.name', read_only=True, default='')

    class Meta:
        model = Registration
        fields = ['id', 'registration_id', 'name', 'email', 'phone', 'event_name', 'ticket_name',
                  'form_data', 'created_at']


class RegistrationCreateSerializer(serializers.Serializer):
    ticket_category_id = serializers.IntegerField(required=False, allow_null=True)
    form_data = serializers.DictField()

    def validate(self, data):
        event = self.context['event']
        now = timezone.now()

        if event.status != 'published':
            raise serializers.ValidationError('Event is not open for registration.')

        if event.registration_end and now >= event.registration_end:
            raise serializers.ValidationError('Registration period has ended.')

        if event.registration_start and now < event.registration_start:
            raise serializers.ValidationError('Registration has not started yet.')

        has_tickets = event.ticket_categories.exists()

        if has_tickets:
            ticket_id = data.get('ticket_category_id')
            if not ticket_id:
                raise serializers.ValidationError('Please select a ticket category.')
            try:
                ticket = TicketCategory.objects.get(pk=ticket_id, event=event)
            except TicketCategory.DoesNotExist:
                raise serializers.ValidationError('Invalid ticket category.')

            if ticket.registration_start and now < ticket.registration_start:
                raise serializers.ValidationError('This ticket category is not open yet.')
            if ticket.registration_end and now >= ticket.registration_end:
                raise serializers.ValidationError('This ticket category registration has ended.')

            if ticket.quantity > 0 and ticket.remaining == 0:
                raise serializers.ValidationError('This ticket category is sold out.')

            data['ticket'] = ticket
        else:
            data['ticket'] = None

        if event.max_registrations > 0 and event.registrations.count() >= event.max_registrations:
            raise serializers.ValidationError('Event is at full capacity.')

        # Validate every configured field on the server; the browser is not trusted.
        form_data = data['form_data']
        fields = list(FormField.objects.filter(event=event))
        labels = {field.label for field in fields}
        for field in fields:
            val = form_data.get(str(field.id), form_data.get(field.label))
            empty = val is None or val == '' or val == []
            if field.is_required and empty:
                raise serializers.ValidationError({field.label: 'This field is required.'})
            if empty:
                continue
            if field.field_type == 'email':
                try:
                    validate_email(str(val))
                except DjangoValidationError:
                    raise serializers.ValidationError({field.label: 'Enter a valid email address.'})
            elif field.field_type == 'phone' and not re.fullmatch(r'\+?[\d\s()\-]{7,20}', str(val)):
                raise serializers.ValidationError({field.label: 'Enter a valid phone number.'})
            elif field.field_type == 'number':
                try:
                    float(val)
                except (TypeError, ValueError):
                    raise serializers.ValidationError({field.label: 'Enter a valid number.'})
            elif field.field_type in ('dropdown', 'radio') and val not in field.options:
                raise serializers.ValidationError({field.label: 'Select one of the available options.'})
            elif field.field_type == 'checkbox' and (not isinstance(val, list) or any(v not in field.options for v in val)):
                raise serializers.ValidationError({field.label: 'Select valid options.'})

        # Unknown form keys are rejected to prevent storing arbitrary payloads.
        valid_keys = labels | {str(field.id) for field in fields}
        if set(form_data) - valid_keys:
            raise serializers.ValidationError({'form_data': 'The submission contains unrecognized fields.'})

        def value_for(field):
            return form_data.get(str(field.id), form_data.get(field.label, ''))
        name_field = next((f for f in fields if 'name' in f.label.lower()), None)
        email_field = next((f for f in fields if f.field_type == 'email'), None)
        if (not name_field or not email_field or not str(value_for(name_field)).strip()
                or not str(value_for(email_field)).strip()):
            raise serializers.ValidationError('The form must collect a participant name and email.')

        return data

    def create(self, validated_data):
        event = self.context['event']
        # Serialize capacity checks with row locks so simultaneous requests cannot
        # oversell a ticket or the event limit.
        with transaction.atomic():
            event = Event.objects.select_for_update().get(pk=event.pk)
            ticket = validated_data['ticket']
            if event.status != 'published':
                raise serializers.ValidationError('Event is not open for registration.')
            if event.registration_end and timezone.now() >= event.registration_end:
                raise serializers.ValidationError('Registration period has ended.')
            if event.max_registrations and event.registrations.count() >= event.max_registrations:
                raise serializers.ValidationError('Event is at full capacity.')
            if ticket:
                ticket = TicketCategory.objects.select_for_update().get(pk=ticket.pk)
                if ticket.quantity and ticket.registrations.count() >= ticket.quantity:
                    raise serializers.ValidationError('This ticket category is sold out.')
        form_data = validated_data['form_data']
        ticket = validated_data['ticket']

        # Extract name and email from form data
        name = form_data.get('name') or form_data.get('full_name') or form_data.get('Full Name', '')
        email = form_data.get('email') or form_data.get('Email', '')
        phone = form_data.get('phone') or form_data.get('Phone', '')

        # Try to find name/email from form fields
        if not name or not email:
            for field in FormField.objects.filter(event=event):
                val = form_data.get(str(field.id)) or form_data.get(field.label, '')
                if field.field_type == 'email' and not email:
                    email = val
                if field.field_type == 'phone' and not phone:
                    phone = val
                if 'name' in field.label.lower() and not name:
                    name = val

        with transaction.atomic():
            # Re-lock and re-check after validation to close the race window.
            event = Event.objects.select_for_update().get(pk=event.pk)
            ticket = TicketCategory.objects.select_for_update().get(pk=ticket.pk) if ticket else None
            if event.status != 'published' or (event.registration_end and timezone.now() >= event.registration_end):
                raise serializers.ValidationError('Registration is closed.')
            if event.max_registrations and event.registrations.count() >= event.max_registrations:
                raise serializers.ValidationError('Event is at full capacity.')
            if ticket and ticket.quantity and ticket.registrations.count() >= ticket.quantity:
                raise serializers.ValidationError('This ticket category is sold out.')
            if Registration.objects.filter(event=event, email__iexact=email).exists():
                raise serializers.ValidationError({'email': 'This email is already registered for this event.'})
            return Registration.objects.create(event=event, ticket_category=ticket, form_data=form_data,
                                               name=name, email=email.strip().lower(), phone=phone)
