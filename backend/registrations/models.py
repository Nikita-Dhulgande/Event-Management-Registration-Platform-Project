from django.db import models
import uuid


class Registration(models.Model):
    registration_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    event = models.ForeignKey('events.Event', on_delete=models.CASCADE, related_name='registrations')
    ticket_category = models.ForeignKey('events.TicketCategory', on_delete=models.SET_NULL,
                                        null=True, related_name='registrations')
    form_data = models.JSONField(default=dict)
    email = models.EmailField()
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=30, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.event.name} ({self.registration_id})"
