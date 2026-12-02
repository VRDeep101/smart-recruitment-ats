# Interview Notification Trigger List

This document describes the simulated notification events required for Day 4.
It does not implement or send real email notifications.

## Naming convention

- Event names use the `interview.*` namespace.
- Payloads use UTC ISO-8601 timestamps.
- Notification events are emitted only after the database transaction succeeds.
- Day 4 consumers must use `eventId` for idempotency and must not deliver duplicate notifications.

## 1. Interview scheduled

| Field | Value |
|---|---|
| Event name | `interview.scheduled` |
| Triggering action | Successful `POST /api/interviews` request |
| Source API/service | Interviews create controller and interview service |
| Intended recipient | Candidate and assigned interviewer, if one is provided |
| Generate when | After the interview and application status update commit successfully |
| Relevant identifiers | `interviewId`, `applicationId`, `candidateId`, `interviewerId`, `organizationId`, `jobId` |

Required payload:

```json
{
  "eventId": "unique-event-uuid",
  "eventName": "interview.scheduled",
  "occurredAt": "2026-12-02T15:40:12.737Z",
  "interviewId": "interview-id",
  "applicationId": "application-id",
  "candidateId": "candidate-id",
  "interviewerId": "interviewer-id-or-null",
  "organizationId": "organization-id",
  "jobId": "job-id-or-null",
  "scheduledAt": "2026-12-03T10:00:00.000Z",
  "endsAt": "2026-12-03T11:00:00.000Z",
  "durationMinutes": 60,
  "roomId": "room-id-or-null",
  "status": "SCHEDULED"
}
```

Idempotency: Use `eventId` plus `interviewId` plus the action type. A retry for the same successful operation must reuse the original event identity.

## 2. Interview rescheduled

| Field | Value |
|---|---|
| Event name | `interview.rescheduled` |
| Triggering action | Successful `PATCH /api/interviews/:interviewId` request |
| Source API/service | Interviews reschedule controller and interview service |
| Intended recipient | Candidate and assigned interviewer |
| Generate when | After the interview update commits successfully |
| Relevant identifiers | `interviewId`, `applicationId`, `candidateId`, `interviewerId`, `organizationId`, `jobId` |

Required payload:

```json
{
  "eventId": "unique-event-uuid",
  "eventName": "interview.rescheduled",
  "occurredAt": "2026-12-02T15:45:12.737Z",
  "interviewId": "interview-id",
  "applicationId": "application-id",
  "candidateId": "candidate-id",
  "interviewerId": "interviewer-id-or-null",
  "organizationId": "organization-id",
  "jobId": "job-id-or-null",
  "previousScheduledAt": "2026-12-03T10:00:00.000Z",
  "previousEndsAt": "2026-12-03T11:00:00.000Z",
  "scheduledAt": "2026-12-04T13:00:00.000Z",
  "endsAt": "2026-12-04T14:00:00.000Z",
  "durationMinutes": 60,
  "roomId": "room-id-or-null",
  "status": "SCHEDULED"
}
```

Idempotency: Use `eventId` plus `interviewId` plus the action type. Do not emit or deliver if rescheduling fails or the status is cancelled/completed.

## 3. Interview cancelled

| Field | Value |
|---|---|
| Event name | `interview.cancelled` |
| Triggering action | Successful `DELETE /api/interviews/:interviewId` request |
| Source API/service | Interviews cancel controller and interview service |
| Intended recipient | Candidate and assigned interviewer |
| Generate when | After the interview status update commits successfully |
| Relevant identifiers | `interviewId`, `applicationId`, `candidateId`, `interviewerId`, `organizationId`, `jobId` |

Required payload:

```json
{
  "eventId": "unique-event-uuid",
  "eventName": "interview.cancelled",
  "occurredAt": "2026-12-02T15:50:12.737Z",
  "interviewId": "interview-id",
  "applicationId": "application-id",
  "candidateId": "candidate-id",
  "interviewerId": "interviewer-id-or-null",
  "organizationId": "organization-id",
  "jobId": "job-id-or-null",
  "scheduledAt": "2026-12-04T13:00:00.000Z",
  "endsAt": "2026-12-04T14:00:00.000Z",
  "durationMinutes": 60,
  "roomId": "room-id-or-null",
  "status": "CANCELLED"
}
```

Idempotency: Use `eventId` plus `interviewId` plus the action type. Do not emit on repeated cancellation requests, completed interviews, or missing interviews.
