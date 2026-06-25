# emakhtaba eLibrary

A digital library platform for borrowing, reading, and managing academic resources. Users can browse a catalogue of PDF documents, borrow them for a set duration, and read them directly in the browser — no downloads required. Administrators upload and manage resources through a dedicated dashboard.

---

## Features

### For Readers
- Browse and search the resource catalogue
- Borrow resources for an hour, day, or week
- Read borrowed documents page-by-page in a secure in-browser reader
- View a countdown timer and return resources early
- See when a borrowed resource will next be available

### For Administrators
- Upload PDF resources with full bibliographic metadata
- Manage users — block/unblock accounts with a reason
- Monitor all active borrows and force-return any resource
- Manage pricing tiers
- View platform analytics

### Platform
- Authenticated document reader — pages served through a token-gated API, never as raw files
- On-demand page generation: pages are converted from PDF on borrow and destroyed on return
- Cover image extracted automatically from every uploaded PDF
- Nightly orphan cleanup runs at 00:05 to catch any leftover page files
- Role-based access control (admin vs. reader)
- Premium and short-term user account types

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Laravel 13 (PHP 8.2) |
| Frontend | React 19 + Vite 8 |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL |
| Auth | Laravel Sanctum (Bearer token) |
| PDF rendering | Spatie PDF-to-Image + Imagick |
| Payments | Stripe (Cashier) |
| Queue | Laravel database queue |
| Storage | Local disk (private PDFs) + public disk (page images) |

---

## Project Structure

```
app/
├── Console/Commands/
│   └── PurgeOrphanedPages.php      # Nightly orphan cleanup command
├── Exceptions/                      # Domain exceptions (borrowing, subscription, etc.)
├── Http/Controllers/Api/
│   ├── AdminController.php
│   ├── AuthController.php
│   ├── BorrowingController.php
│   ├── PaymentController.php
│   ├── PricingController.php
│   └── ResourceController.php
├── Jobs/
│   ├── GenerateResourcePages.php   # Converts all PDF pages on borrow
│   └── ProcessPdfPages.php         # Converts page 1 (cover) on upload
├── Models/
│   ├── BorrowingRecord.php
│   ├── PricingConfig.php
│   ├── Resource.php
│   ├── ResourcePageImage.php
│   └── User.php
└── Services/
    ├── BorrowingService.php
    └── PricingService.php

resources/js/
├── api/                            # Axios API helpers
├── components/
│   ├── ErrorBoundary.jsx
│   ├── Layout.jsx
│   ├── Logo.jsx
│   ├── Navbar.jsx
│   └── ProtectedRoute.jsx
├── contexts/AuthContext.jsx
└── pages/
    ├── Browse.jsx
    ├── Dashboard.jsx
    ├── Login.jsx
    ├── Pricing.jsx
    ├── Reader.jsx                  # In-browser document reader
    ├── Register.jsx
    ├── ResourceDetail.jsx
    └── admin/
        ├── Admin.jsx
        ├── AdminBorrows.jsx
        ├── AdminPricing.jsx
        ├── AdminResources.jsx
        └── AdminUsers.jsx
```

---

## Local Development Setup

### Prerequisites

- [Devilbox](https://devilbox.readthedocs.io/) (PHP 8.2, PostgreSQL, Apache)
- Node.js 20+ on host (for `npm run build`)
- Imagick PHP extension (for PDF-to-image conversion)

### 1. Clone and configure

```bash
git clone https://github.com/ShadrackKimutai/emakhtaba-eLibrary-App.git
cd emakhtaba-eLibrary-App
cp .env.example .env
```

Edit `.env` and set:

```env
APP_URL=http://emakhtaba.co.ke
DB_CONNECTION=pgsql
DB_HOST=pgsql
DB_PORT=5432
DB_DATABASE=mkataba
DB_USERNAME=postgres
DB_PASSWORD=

QUEUE_CONNECTION=database

STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
```

### 2. Install dependencies

```bash
composer install
npm install
```

### 3. Generate key and run migrations

Run these inside the Devilbox PHP container:

```bash
php artisan key:generate
php artisan migrate
php artisan storage:link
```

### 4. Build the frontend

Run on the **host** (requires Node 20+):

```bash
npm run build
```

### 5. Start the queue worker

The queue worker handles PDF page generation in the background. Start it inside the container and keep it running:

```bash
php artisan queue:work --sleep=3 --tries=3 --timeout=3600
```

### 6. Set up the scheduler

Add this to the container's crontab to enable the nightly cleanup:

```
* * * * * cd /path/to/project && php artisan schedule:run >> /dev/null 2>&1
```

---

## API Overview

All endpoints are prefixed with `/api`.

### Public

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register-premium` | Register a premium account |
| POST | `/auth/register-shortterm` | Register a short-term account |
| POST | `/auth/login` | Login |
| GET | `/resources` | Browse resources (supports `?search=`) |
| GET | `/resources/{id}` | Resource detail |
| GET | `/pricing` | Pricing tiers |

### Authenticated (`Bearer` token required)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/logout` | Logout |
| GET | `/auth/me` | Current user |
| GET | `/resources/{id}/pages/{page}` | Fetch a page image (requires active borrow) |
| GET | `/resources/{id}/pages-progress` | Page generation progress |
| POST | `/borrowing/initiate` | Borrow a resource |
| GET | `/borrowing/my-resources` | Active borrows |
| POST | `/borrowing/{id}/relinquish` | Return a resource |
| POST | `/payment/process` | Process payment |

### Admin (`is_admin` required)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/users` | List users |
| POST | `/admin/users/{id}/block` | Block a user |
| POST | `/admin/users/{id}/unblock` | Unblock a user |
| GET | `/admin/resources` | List all resources |
| POST | `/admin/resources/upload` | Upload a PDF resource |
| DELETE | `/admin/resources/{id}` | Delete a resource |
| GET | `/admin/borrows` | All active borrows |
| POST | `/admin/borrows/{id}/return` | Force-return a borrow |
| POST | `/admin/borrows/return-all` | Return all active borrows |
| GET | `/admin/analytics` | Platform analytics |

---

## How the Reader Works

1. User borrows a resource → `GenerateResourcePages` job is queued
2. Worker converts PDF pages 2–N to JPEG in the background (page 1 was already converted at upload as the cover)
3. Reader polls `/resources/{id}/pages-progress` every 2.5 seconds, showing a preparation progress bar
4. Once all pages are ready the reader opens, serving each page through the authenticated API
5. Pages are served as image blobs — no raw file URLs are ever exposed in the browser
6. On return, all reading pages (2–N) are deleted from disk and database; page 1 is kept as the browse cover
7. The nightly `pages:purge-orphaned` command catches any pages that weren't cleaned up (e.g. if a borrow expired without an explicit return)

---

## Artisan Commands

```bash
# Run the nightly orphan purge manually
php artisan pages:purge-orphaned

# Clear all failed queue jobs
php artisan queue:flush

# Check scheduler (should output next scheduled run times)
php artisan schedule:list
```

---

## User Account Types

| Type | Borrow limit | Borrow duration | Pricing |
|---|---|---|---|
| Short-term | Configurable | Hour / Day / Week | Pay per borrow |
| Premium | Configurable | Up to 1 month | Monthly subscription |
| Admin | — | — | — |

---

## License

Private — all rights reserved.
