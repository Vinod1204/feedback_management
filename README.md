# Staff Feedback and Complaint Management Platform

A full-stack complaint and feedback platform with transparent tracking, role-based workflows, polling, public impact updates, and analytics hotspot detection.

## Stack

- Frontend: Next.js (TypeScript), React, Tailwind CSS, shadcn-style UI components
- Backend: Node.js, Express.js, MongoDB with Mongoose
- Auth: JWT with role-based route protection

## Core Features Implemented

- Unique tracking ID for every complaint: `NEO-YYYY-001`
- Case lifecycle statuses: New, Assigned, In Progress, Pending, Resolved, Escalated
- 7-working-day escalation job for unresponded assigned cases
- Role-based access:
  - Staff: submit complaints/feedback (anonymous option), view own cases, vote in polls, read hub
  - Secretariat/Management: view all cases, assign case managers, manage polls, publish hub content
  - Case Manager: update assigned case status and responses
  - Admin: manage users and analytics access
- Public hub:
  - Quarterly Digest entries
  - Impact Tracking table
  - Searchable Minutes Archive with PDF uploads
- Polling:
  - Poll creation by Secretariat/Admin
  - One vote per staff member per poll
  - Result charts shown after voting
- Analytics dashboard:
  - Case counts by status/category/department
  - Open case load by department
  - Hotspot flagging when 5+ open cases share same department + category

## Project Structure

- backend: Express API, MongoDB models, escalation job
- frontend: Next.js app with role-aware dashboard

## Setup

1. Install Node.js 18+ and MongoDB.
2. Copy `.env.example` to `.env` in the project root.
3. Install dependencies:

```bash
npm install
npm run install:all
```

4. Start development servers:

```bash
npm run dev
```

- Backend runs on `http://localhost:4000`
- Frontend runs on `http://localhost:3000`

## API Overview

- `POST /api/auth/register` staff registration
- `POST /api/auth/login` login
- `GET /api/auth/me` current user
- `POST /api/auth/users` admin creates users
- `GET /api/auth/case-managers` list assignable managers

- `POST /api/cases` create case (supports file upload)
- `GET /api/cases` role-scoped case listing
- `GET /api/cases/track/:trackingId` track single case
- `PATCH /api/cases/:id/assign` assign case manager
- `PATCH /api/cases/:id/status` update status
- `POST /api/cases/:id/notes` add manager/secretariat notes

- `POST /api/polls` create poll
- `GET /api/polls` list polls and vote state
- `POST /api/polls/:id/vote` vote once
- `PATCH /api/polls/:id/close` close poll

- `GET /api/hub/digests` and `POST /api/hub/digests`
- `GET /api/hub/impacts` and `POST /api/hub/impacts`
- `GET /api/hub/minutes?search=...` and `POST /api/hub/minutes`

- `GET /api/analytics/overview`

## Notes

- Uploaded files are served via `/uploads/*`.
- The escalation job runs on weekday mornings and escalates cases after 7 working days without first response.
- For production, use secure JWT secrets, HTTPS, and a managed MongoDB deployment.
