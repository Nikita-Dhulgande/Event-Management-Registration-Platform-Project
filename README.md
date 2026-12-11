# Event Management & Registration Platform

## Tech Stack
- **Backend**: Django 6.1 + Django REST Framework + SimpleJWT
- **Frontend**: React 19 + Vite + Tailwind CSS v4
- **Database**: PostgreSQL

**Why this stack?** Django and DRF provide a structured API, built-in password hashing, and server-side permissions. React supports the interactive landing page and form builders, while Vite keeps local development fast. PostgreSQL provides transactional data storage, JSON support for configurable form and section content, and strong Django integration.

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

## Deploy to Vercel

The Vite frontend and Django API are deployed as two Vercel projects from this repository. Vercel supports Django applications as Python Functions; the project uses an external PostgreSQL database and S3-compatible object storage so database records and uploaded images persist between function invocations. See Vercel's [Django deployment guide](https://vercel.com/docs/frameworks/full-stack/django) and [Vite SPA routing guide](https://vercel.com/docs/frameworks/frontend/vite#using-vite-to-make-spas).

### 1. Create production services

- Create a PostgreSQL database with a provider that allows connections from Vercel. Keep its connection URL private.
- Create a public S3-compatible object storage bucket for organization logos and event images. Configure public read access through a custom CDN domain and keep write credentials private. Cloudflare R2 is one option.
- For confirmation emails, use SendGrid and create an API key. Local Mailpit settings do not send production email.

### 2. Deploy the Django API

Import the repository into Vercel as a project and set **Root Directory** to `backend`. Vercel should detect Django and install `requirements.txt`. Add these environment variables for Production and Preview as appropriate:

| Variable | Value |
| --- | --- |
| `SECRET_KEY` | A long, randomly generated private Django secret |
| `DEBUG` | `False` |
| `DATABASE_URL` | The PostgreSQL connection URL from the database provider |
| `ALLOWED_HOSTS` | The stable API deployment host (for example `your-api.vercel.app`) plus any custom API domain |
| `CORS_ALLOWED_ORIGINS` | Exact frontend origins, comma separated (for example `https://your-frontend.vercel.app`) |
| `CORS_ALLOWED_ORIGIN_REGEXES` | Optional comma-separated origin regexes; the default permits preview URLs from this frontend Vercel project |
| `CSRF_TRUSTED_ORIGINS` | Exact trusted HTTPS origins, comma separated |
| `FRONTEND_URL` | The deployed frontend origin, without a trailing slash |
| `AWS_STORAGE_BUCKET_NAME` | Bucket name |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Private bucket write credentials |
| `AWS_S3_ENDPOINT_URL` | S3-compatible endpoint (for R2: `https://<account-id>.r2.cloudflarestorage.com`) |
| `AWS_S3_REGION_NAME` | `auto` for R2, otherwise the bucket's region |
| `AWS_S3_CUSTOM_DOMAIN` | Public CDN hostname for uploaded images, without `https://` |
| `EMAIL_PROVIDER` | `sendgrid` |
| `SENDGRID_API_KEY` | Private SendGrid API key |
| `DEFAULT_FROM_EMAIL` | A verified sender address |

After the API project has its production variables, install and link the Vercel CLI from the `backend` directory (`npm install --global vercel`, then `vercel link`) and select the API project. Pull the production variables into an ignored local file and run migrations without replacing your normal `.env`:

```powershell
vercel env pull .env.production --environment=production
$env:DOTENV_FILE = '.env.production'
python manage.py migrate
python manage.py createsuperuser  # optional, for Django admin
Remove-Item Env:DOTENV_FILE
```

Do not open, paste, or commit `.env.production`. Do not put database or storage secrets in frontend variables.

### 3. Deploy the React frontend

Create a second Vercel project from the same repository and set **Root Directory** to `frontend`. Use the Vite preset, build command `npm run build`, and output directory `dist`. Before deploying, add `VITE_API_BASE_URL` in that frontend project's Production environment with the API deployment URL plus `/api`, for example `https://your-api.vercel.app/api`, then redeploy the frontend. Vite embeds this setting at build time; adding it after a deployment does not update an already-built site. Without it, API calls use `/api` on the frontend domain and registration/login will fail. This value is public because it is compiled into the browser app; never place credentials in a `VITE_` variable. The included `frontend/vercel.json` routes app paths such as `/dashboard` and `/event/example` back to the SPA entry point.

Once Vercel assigns the final frontend domain, add that exact HTTPS origin to the API's `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `FRONTEND_URL`, then redeploy the API. Preview URLs for this frontend project are allowed by the default `CORS_ALLOWED_ORIGIN_REGEXES` pattern; set that variable to a comma-separated list if you need to customize the allowed preview domains.

Uploaded media must use the configured object storage in production; Vercel function filesystems are not durable. The API remains deployable without storage for local development, but production image uploads require the bucket settings above.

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

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o| LANDING_PAGE : has
    LANDING_PAGE ||--o{ LANDING_SECTION : contains
    EVENT ||--o{ TICKET_CATEGORY : offers
    EVENT ||--o{ FORM_FIELD : configures
    EVENT ||--o{ REGISTRATION : receives
    TICKET_CATEGORY ||--o{ REGISTRATION : selected_for
```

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

## Known Limitations and Submission Items
- The platform admin panel is optional and is not implemented; Django's built-in `/admin/` is available to a superuser for basic model administration.
- The automated backend suite currently covers the primary organization-to-public-registration flow and key ownership/capacity checks. The project does not include browser automation, so manually review the responsive UI and the complete flow before recording a demo.
- No hosted deployment or demo video is included in this repository. Add those links to the submission form when ready.

## Assumptions
- All registrations are free (no payment)
- Slug auto-generated from event name
- Email delivery uses Mailpit locally by default; configure SendGrid for delivery outside development. Delivery errors are logged and do not undo a successful registration.

## Verification
Run `npm run build` in `frontend` and `python manage.py check` plus `python manage.py test` in `backend`. Set `DB_ENGINE=django.db.backends.sqlite3` for a local SQLite run; PostgreSQL remains the recommended deployment database.
