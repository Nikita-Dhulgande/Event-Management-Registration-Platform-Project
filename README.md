# Event Management & Registration Platform

## Tech Stack
- **Backend**: Django 6 + Django REST Framework + SimpleJWT
- **Frontend**: React 18 + Vite + Tailwind CSS v4
- **Database**: PostgreSQL

**Why PostgreSQL?** ACID compliance, JSON field support (for form data, section content), and excellent Django integration.

## Setup

### 1. PostgreSQL
Create a database named `eventplatform` and a user with access.

### 2. Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # Windows: copy .env.example .env
# Fill in database and email settings. For a quick local run, set
# DB_ENGINE=django.db.backends.sqlite3 in .env and remove the PostgreSQL values.
python manage.py migrate
python manage.py runserver
```
Create an organization through `/register` in the frontend. The optional admin account is created with `python manage.py createsuperuser`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:5173, API at http://localhost:8000.

Copy `backend/.env.example` to `backend/.env` and add local credentials there. The root `.gitignore` excludes `.env` files while allowing `.env.example` templates. Never commit populated environment files or API keys.

## Test credentials
Register a fresh organization at `http://localhost:5173/register`. No shared credentials are committed to the repository.

## Database Schema
- **Organization** – custom user model (name, email, phone, logo, description)
- **Event** – belongs to org (name, slug, category, date, mode, venue, status, banner)
- **LandingPage** – one-to-one with Event (colors, font, template, heading)
- **LandingSection** – belongs to LandingPage (type, title, content JSON, order)
- **TicketCategory** – belongs to Event (name, quantity, dates)
- **FormField** – belongs to Event (label, type, required, options JSON, order)
- **Registration** – belongs to Event + TicketCategory (UUID id, form_data JSON, name, email)

## Core features
- Organization registration/login, org scoped API access, dashboard, event creation and management.
- Editable landing page sections, appearance, preview and public event page.
- Dynamic form fields with server-side required, email, phone, number, and choice validation.
- Free ticket categories, seat limits, registration windows, publishing controls and public registration.
- Registration confirmation page/email, participant detail, search/filter and CSV export.
- Responsive React UI with loading and empty states.

## Features Skipped
- Admin panel (Module 10 – Bonus)
- QR code tickets (Bonus)
- Drag-and-drop reorder (Bonus) – up/down buttons implemented instead
- Registrations-over-time chart (Bonus)

## Assumptions
- All registrations are free (no payment)
- Slug auto-generated from event name
- Email delivery uses Mailpit locally by default; configure SendGrid for delivery outside development. Delivery errors are logged and do not undo a successful registration.

## Verification
Run `npm run build` in `frontend` and `python manage.py check` plus `python manage.py test` in `backend`. Set `DB_ENGINE=django.db.backends.sqlite3` for a local SQLite run; PostgreSQL remains the recommended deployment database.
