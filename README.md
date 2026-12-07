# Resolve IT – Hospitality Management System (NEAM Health Care)

A single web portal where **patients** raise complaints, **management** allocates them to the right **resolver**, and resolvers close them – with live status tracking and a feedback system.

Built with **HTML, CSS and vanilla JavaScript only** (no frameworks, no build step). UI follows the NEAM Health Care brand: clean black-and-white cards, soft grey inputs, a modal complaint form and a branded login screen.

## Features

| Role | What they can do |
|------|------------------|
| **Patient** | Register / log in, raise a complaint (category, ward, room, priority), track it on a 4-step tracker (Submitted → Assigned → In Progress → Completed), view the activity log, give star rating + comment once work is completed |
| **Management** | Dashboard with live stats, filter/search all complaints, assign each complaint to the matching resolver (water → plumber, electrical → electrician, cleaning → cleaner, furniture → carpenter), one-click auto-assign by lowest workload, view feedback and resolver performance |
| **Resolver** | Sees only complaints assigned to him, starts work, adds a note and clicks **Completed** – the patient's tracker updates instantly and the patient is asked for feedback |

## Run it

No installation needed.

1. Download / clone the repo
2. Open `index.html` in any browser (or use the VS Code *Live Server* extension)

## Demo logins

| Role | Email | Password |
|------|----------|----------|
| Patient | `patient@neam.com` | `patient123` |
| Management | `admin@neam.com` | `admin123` |
| Resolver (plumber) | `plumber@neam.com` | `plumber123` |
| Resolver (electrician) | `electrician@neam.com` | `electrician123` |
| Resolver (cleaner) | `cleaner@neam.com` | `cleaner123` |
| Resolver (carpenter) | `carpenter@neam.com` | `carpenter123` |

Tip: open the portal in **two browser tabs** (e.g. Patient and Management). Changes made in one tab appear in the other automatically.

## Project structure

```
resolve-it/
├── index.html        Login page (role selector + patient sign-up)
├── patient.html      Patient portal (New Complaint opens as a modal)
├── management.html   Management dashboard
├── resolver.html     Resolver work queue
├── style.css         Shared styles (NEAM black & white theme)
├── app.js            All logic: data layer, login, 3 role pages
├── images/
│   ├── logo.png        NEAM Health Care logo (transparent)
│   └── login-bg.jpg    Login page background
├── README.md
└── INTERVIEW_GUIDE.md
```

## How it works

- Data (users, complaints, feedback) is stored in the browser's **localStorage** and seeded with demo data on first run.
- The logged-in user is kept in **sessionStorage** (per tab).
- Each page has `<body data-page="...">`; `app.js` reads it and runs the matching function.
- Pages are rendered with JavaScript template literals; all user text is HTML-escaped.

## Limitations (frontend-only demo)

- No real backend or database; data lives in the browser.
- Passwords are stored in plain text for demo purposes only.

## Future improvements

Backend with REST API (Node/Express or Spring Boot) and a database, hashed passwords + JWT, email/SMS notifications, image upload for complaints, SLA timers and analytics charts.
