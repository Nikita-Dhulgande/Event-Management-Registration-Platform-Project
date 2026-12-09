from datetime import date, time
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from accounts.models import Organization
from .models import Event, LandingPage, FormField, TicketCategory


@override_settings(
    EMAIL_PROVIDER='mailpit',
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    SECURE_SSL_REDIRECT=False,
)
class EventOwnershipAndPublicFlowTests(TestCase):
    def setUp(self):
        self.owner = Organization.objects.create_user('owner@example.com', 'StrongPass123!', name='Owner', phone='1234567890')
        self.other = Organization.objects.create_user('other@example.com', 'StrongPass123!', name='Other', phone='1234567890')
        self.event = Event.objects.create(
            organization=self.owner, name='Hiring Meetup', slug='hiring-meetup', description='Meet the team',
            category='meetup', date=date(2030, 5, 20), start_time=time(10), end_time=time(12), mode='offline',
            venue='Hall A', organizer_name='Owner', contact_email='owner@example.com', status='published',
            max_registrations=1,
        )
        LandingPage.objects.create(event=self.event, heading=self.event.name)
        FormField.objects.create(event=self.event, label='Full Name', field_type='text', is_required=True, order=0)
        FormField.objects.create(event=self.event, label='Email', field_type='email', is_required=True, order=1)
        self.ticket = TicketCategory.objects.create(event=self.event, name='General', quantity=1)
        self.client = APIClient()

    def test_organizations_only_see_their_own_events(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get('/api/events/').data, [])
        self.assertEqual(self.client.get(f'/api/events/{self.event.pk}/').status_code, 404)

    def test_public_registration_saves_registration_and_respects_capacity(self):
        payload = {'ticket_category_id': self.ticket.pk, 'form_data': {'Full Name': 'Avery', 'Email': 'avery@example.com'}}
        first = self.client.post('/api/registrations/public/hiring-meetup/', payload, format='json')
        self.assertEqual(first.status_code, 201, first.data)
        self.assertTrue(first.data['registration_id'])
        self.assertEqual(first.data['name'], 'Avery')
        second = self.client.post('/api/registrations/public/hiring-meetup/', payload, format='json')
        self.assertEqual(second.status_code, 400)

    def test_public_registration_validates_email_server_side(self):
        payload = {'ticket_category_id': self.ticket.pk, 'form_data': {'Full Name': 'Avery', 'Email': 'not-an-email'}}
        response = self.client.post('/api/registrations/public/hiring-meetup/', payload, format='json')
        self.assertEqual(response.status_code, 400)

    def test_organization_can_create_publish_register_and_export_event(self):
        register = self.client.post('/api/auth/register/', {
            'name': 'New Org', 'email': 'new@example.com', 'phone': '+15551234567',
            'description': 'A new organizer', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(register.status_code, 201, register.data)
        login = self.client.post('/api/auth/login/', {
            'email': 'new@example.com', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(login.status_code, 200, login.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        created = self.client.post('/api/events/', {
            'name': 'Product Demo Day', 'description': 'A full platform flow', 'category': 'meetup',
            'date': '2030-08-01', 'start_time': '10:00:00', 'end_time': '12:00:00',
            'mode': 'online', 'venue': '', 'organizer_name': 'New Org',
            'contact_email': 'new@example.com', 'contact_phone': '+15551234567',
        }, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        event_id, slug = created.data['id'], created.data['slug']
        self.assertEqual(self.client.patch(f'/api/events/{event_id}/landing/', {
            'heading': 'Build better products', 'primary_color': '#123456',
        }, format='json').status_code, 200)
        self.assertEqual(self.client.post(f'/api/events/{event_id}/landing/sections/', {
            'section_type': 'about', 'title': 'About', 'content': {'text': 'Join us'}, 'order': 0,
        }, format='json').status_code, 201)
        self.assertEqual(self.client.post(f'/api/events/{event_id}/fields/', {
            'label': 'Full Name', 'field_type': 'text', 'is_required': True,
        }, format='json').status_code, 201)
        self.assertEqual(self.client.post(f'/api/events/{event_id}/fields/', {
            'label': 'Email', 'field_type': 'email', 'is_required': True,
        }, format='json').status_code, 201)
        ticket = self.client.post(f'/api/events/{event_id}/tickets/', {
            'name': 'General', 'quantity': 4,
        }, format='json')
        self.assertEqual(ticket.status_code, 201, ticket.data)
        self.assertEqual(self.client.post(f'/api/events/{event_id}/publish/', {'action': 'publish'}, format='json').status_code, 200)

        public_event = self.client.get(f'/api/events/public/{slug}/')
        self.assertEqual(public_event.status_code, 200)
        self.assertEqual(public_event.data['landing_page']['heading'], 'Build better products')
        self.client.credentials()  # Public participant routes do not require organizer auth.
        registration = self.client.post(f'/api/registrations/public/{slug}/', {
            'ticket_category_id': ticket.data['id'],
            'form_data': {'Full Name': 'Jordan', 'Email': 'jordan@example.com'},
        }, format='json')
        self.assertEqual(registration.status_code, 201, registration.data)
        self.client.force_authenticate(Organization.objects.get(email='new@example.com'))
        participants = self.client.get(f'/api/registrations/event/{event_id}/')
        self.assertEqual(participants.status_code, 200)
        self.assertEqual(participants.data[0]['name'], 'Jordan')
        self.assertEqual(self.client.get(f'/api/registrations/event/{event_id}/export/').status_code, 200)
