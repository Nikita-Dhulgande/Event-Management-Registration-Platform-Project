from django.contrib import admin
from .models import Event, LandingPage, LandingSection, TicketCategory, FormField

admin.site.register(Event)
admin.site.register(LandingPage)
admin.site.register(TicketCategory)
admin.site.register(FormField)
