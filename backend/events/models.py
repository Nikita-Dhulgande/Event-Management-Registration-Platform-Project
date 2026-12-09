from django.db import models
from django.utils.text import slugify
import uuid


class Event(models.Model):
    MODE_CHOICES = [('online', 'Online'), ('offline', 'Offline')]
    STATUS_CHOICES = [('draft', 'Draft'), ('published', 'Published'), ('closed', 'Closed')]
    CATEGORY_CHOICES = [
        ('conference', 'Conference'), ('workshop', 'Workshop'), ('seminar', 'Seminar'),
        ('hackathon', 'Hackathon'), ('meetup', 'Meetup'), ('webinar', 'Webinar'), ('other', 'Other'),
    ]

    organization = models.ForeignKey('accounts.Organization', on_delete=models.CASCADE, related_name='events')
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, max_length=300)
    description = models.TextField()
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    mode = models.CharField(max_length=10, choices=MODE_CHOICES)
    venue = models.CharField(max_length=500, blank=True)
    organizer_name = models.CharField(max_length=255)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=20, blank=True)
    banner = models.ImageField(upload_to='event_banners/', blank=True, null=True)
    logo = models.ImageField(upload_to='event_logos/', blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    max_registrations = models.PositiveIntegerField(default=0, help_text='0 = unlimited')
    registration_start = models.DateTimeField(null=True, blank=True)
    registration_end = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            n = 1
            while Event.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"
                n += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class LandingPage(models.Model):
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='landing_page')
    heading = models.CharField(max_length=255, blank=True)
    highlights = models.TextField(blank=True)
    primary_color = models.CharField(max_length=7, default='#6366f1')
    secondary_color = models.CharField(max_length=7, default='#f59e0b')
    font_family = models.CharField(max_length=100, default='Inter')
    template = models.CharField(max_length=50, default='modern')
    sections_order = models.JSONField(default=list)

    def __str__(self):
        return f"Landing page for {self.event.name}"


class LandingSection(models.Model):
    SECTION_TYPES = [
        ('about', 'About'), ('schedule', 'Schedule'), ('speakers', 'Speakers'),
        ('sponsors', 'Sponsors'), ('venue', 'Venue'), ('faq', 'FAQ'), ('contact', 'Contact'),
    ]
    landing_page = models.ForeignKey(LandingPage, on_delete=models.CASCADE, related_name='sections')
    section_type = models.CharField(max_length=50, choices=SECTION_TYPES)
    title = models.CharField(max_length=255)
    content = models.JSONField(default=dict)
    order = models.PositiveIntegerField(default=0)
    is_visible = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']


class TicketCategory(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='ticket_categories')
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    quantity = models.PositiveIntegerField(default=0, help_text='0 = unlimited')
    registration_start = models.DateTimeField(null=True, blank=True)
    registration_end = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.name} - {self.event.name}"

    @property
    def registered_count(self):
        return self.registrations.count()

    @property
    def remaining(self):
        if self.quantity == 0:
            return None
        return max(0, self.quantity - self.registered_count)


class FormField(models.Model):
    FIELD_TYPES = [
        ('text', 'Short Text'), ('textarea', 'Long Text'), ('email', 'Email'),
        ('phone', 'Phone'), ('number', 'Number'), ('dropdown', 'Dropdown'),
        ('radio', 'Radio'), ('checkbox', 'Checkbox'), ('date', 'Date'),
    ]
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='form_fields')
    label = models.CharField(max_length=255)
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES)
    is_required = models.BooleanField(default=False)
    options = models.JSONField(default=list, blank=True)
    order = models.PositiveIntegerField(default=0)
    placeholder = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.label} ({self.field_type})"
