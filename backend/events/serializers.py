from rest_framework import serializers
from .models import Event, LandingPage, LandingSection, TicketCategory, FormField


class TicketCategorySerializer(serializers.ModelSerializer):
    registered_count = serializers.ReadOnlyField()
    remaining = serializers.ReadOnlyField()

    class Meta:
        model = TicketCategory
        fields = ['id', 'name', 'description', 'quantity', 'registration_start',
                  'registration_end', 'registered_count', 'remaining']


class FormFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormField
        fields = ['id', 'label', 'field_type', 'is_required', 'options', 'order', 'placeholder']


class LandingSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LandingSection
        fields = ['id', 'section_type', 'title', 'content', 'order', 'is_visible']


class LandingPageSerializer(serializers.ModelSerializer):
    sections = LandingSectionSerializer(many=True, read_only=True)

    class Meta:
        model = LandingPage
        fields = ['id', 'heading', 'highlights', 'primary_color', 'secondary_color',
                  'font_family', 'template', 'sections_order', 'sections']


class EventListSerializer(serializers.ModelSerializer):
    ticket_categories = TicketCategorySerializer(many=True, read_only=True)
    total_registrations = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = ['id', 'name', 'slug', 'category', 'date', 'start_time', 'end_time',
                  'mode', 'venue', 'banner', 'status', 'created_at', 'ticket_categories',
                  'total_registrations', 'max_registrations', 'registration_start', 'registration_end']

    def get_total_registrations(self, obj):
        return obj.registrations.count()


class EventDetailSerializer(serializers.ModelSerializer):
    ticket_categories = TicketCategorySerializer(many=True, read_only=True)
    form_fields = FormFieldSerializer(many=True, read_only=True)
    landing_page = LandingPageSerializer(read_only=True)
    total_registrations = serializers.SerializerMethodField()
    organization_name = serializers.CharField(source='organization.name', read_only=True)

    class Meta:
        model = Event
        fields = ['id', 'name', 'slug', 'description', 'category', 'date', 'start_time',
                  'end_time', 'mode', 'venue', 'organizer_name', 'contact_email', 'contact_phone',
                  'banner', 'logo', 'status', 'max_registrations', 'registration_start',
                  'registration_end', 'created_at', 'ticket_categories', 'form_fields',
                  'landing_page', 'total_registrations', 'organization_name']

    def get_total_registrations(self, obj):
        return obj.registrations.count()


class EventWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ['id', 'slug', 'name', 'description', 'category', 'date', 'start_time', 'end_time',
                  'mode', 'venue', 'organizer_name', 'contact_email', 'contact_phone',
                  'banner', 'logo', 'max_registrations', 'registration_start', 'registration_end']
        read_only_fields = ['id', 'slug']

    def validate(self, attrs):
        start = attrs.get('start_time', getattr(self.instance, 'start_time', None))
        end = attrs.get('end_time', getattr(self.instance, 'end_time', None))
        if start and end and end <= start:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        reg_start = attrs.get('registration_start', getattr(self.instance, 'registration_start', None))
        reg_end = attrs.get('registration_end', getattr(self.instance, 'registration_end', None))
        if reg_start and reg_end and reg_end <= reg_start:
            raise serializers.ValidationError({'registration_end': 'Registration end must be after it starts.'})
        return attrs
