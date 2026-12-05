# Smart Recruitment & ATS

Qveto Technologies Web Development Project 1

## About

Web app to manage hiring in one place: job posts, applications, interviews, offers, and onboarding. Admin, HR, and Candidate have separate dashboards, and access is enforced on the server.

## Features

- Role-based dashboards (Admin, HR, Candidate)
- Job posting and online applications
- Pipeline: Applied → Screening → Interview → Selected → Offered
- Interview scheduling and email notifications
- Offer letter generation
- Hiring analytics

## Tech Stack

- Frontend: React, HTML, CSS, JavaScript/TypeScript
- Backend: Node.js, Express
- Database: PostgreSQL
- Tests: unit, API, and browser E2E (planned)

## Contributors

| # | Name | GitHub | Branch |
|---|---|---|---|
| 1 | Deep Lambhade  | [@VRDeep101](https://github.com/VRDeep101) | main |
| 2 | Harinee M | [@harinee-m](https://github.com/harinee-m) | dev/harinee-m |
| 3 | Ilamukilan S | [@ilamukilan29-glitch](https://github.com/ilamukilan29-glitch) | dev/Ilamukilan |
| 4 | <Name> | [@<username>](https://github.com/<username>) | dev/<username> |
| 5 | <Name> | [@<username>](https://github.com/<username>) | dev/<username> |

## Contributing

- Work only in your branch `dev/<username>`.
- Commit every day. Use prefixes: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`.
- Open a Pull Request to `main`. The lead reviews and merges.
- Never commit `.env` files, secrets, or resumes.

## Setup

### Backend authentication module

```bash
cd backend
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

Configure `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_ISSUER`,
`JWT_AUDIENCE`, `CORS_ORIGIN`, and `UPLOAD_DIR` in `.env`. Do not commit real secrets.

Day 5 security variables:

- `CORS_METHODS`: comma-separated HTTP methods allowed by CORS.
- `CORS_ALLOWED_HEADERS`: comma-separated request headers allowed by CORS.
- `TRUST_PROXY`: trusted reverse-proxy hop count. Use `0` when no proxy exists.
- `AUTH_RATE_LIMIT_WINDOW_MS`: authentication rate-limit window in milliseconds.
- `AUTH_RATE_LIMIT_MAX`: maximum login attempts within the configured window.

Production deployments must use explicit HTTPS frontend origins in `CORS_ORIGIN`
and must not use wildcard origins or localhost origins. Never commit `.env`.

### Authentication endpoints

| Method | Endpoint | Body / Authorization | Success |
|---|---|---|---|
| POST | `/api/auth/register` | `{ "name", "email", "password" }` | `201`, candidate account |
| POST | `/api/auth/login` | `{ "email", "password" }` | `200`, JWT and safe user |
| GET | `/api/auth/me` | `Authorization: Bearer <token>` | `200`, current user |

### Candidate resume endpoint

| Method | Endpoint | Body / Authorization | Success |
|---|---|---|---|
| POST | `/api/candidate/resume` | `Authorization: Bearer <candidate-token>` and multipart field `resume` | `200`, resume metadata |

### Interview endpoints

| Method | Endpoint | Authorization | Success |
|---|---|---|---|
| POST | `/api/interviews` | `Bearer <ADMIN-or-HR-token>` | `201`, scheduled interview |
| PATCH | `/api/interviews/:interviewId` | `Bearer <ADMIN-or-HR-token>` | `200`, rescheduled interview |
| DELETE | `/api/interviews/:interviewId` | `Bearer <ADMIN-or-HR-token>` | `200`, cancelled interview |

Public registration always creates `CANDIDATE` accounts. Privileged roles must
be assigned by a trusted administrative process. Authentication failures use
`401`; authorization failures use `403`. Errors use the shared
`success`/`message`/`error.code` response format.

## Limitations

Internship prototype. Email and payments may be mocked.)
