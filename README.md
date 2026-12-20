# Opplyn — Smart Opportunity Management Platform

Opplyn is a full-stack **MERN** (`MongoDB`, `Express.js`, `React`, `Node.js`) career and job-application workspace built for structured opportunity tracking, interview preparation, recruiter follow-ups, and real-time career analytics.

---

## Implemented Features

1. **Application Journey Timeline**
   - Tracks 9 stages: `Application Submitted`, `Assessment Received`, `Assessment Completed`, `Interview Scheduled`, `Interview Completed`, `Offer Received`, `Selected`, `Rejected`, `Withdrawn`.
   - Visual vertical timeline on the Application Details page showing completed, current, and upcoming stages.
   - Records date/time for each transition in `statusHistory`, prevents duplicate entries when status has not changed, and supports editing notes on individual timeline events.

2. **Smart Follow-up Assistant**
   - Set follow-up dates per application with editable 5–7 day interval suggestions (`+5d`, `+6d`, `+7d`).
   - Visual indicators: `Upcoming`, `Due Today`, `Overdue`, `Completed`.
   - Separate Overdue and Upcoming panels on the Dashboard and Follow-ups page, with recruiter communication notes and one-click completion.
   - Does not send automated emails or external notifications.

3. **Career Insights & Analytics**
   - Real MongoDB calculations for total applications, interviews received, offers received, rejections, interview conversion rate, offer conversion rate, monthly activity, status distribution, top roles, and company distribution.
   - Powered by Recharts (Monthly Trend LineChart, Status Donut PieChart, Conversion Funnel BarChart, Application Activity BarChart) with date-range filters and empty states.

4. **Interview Preparation Workspace (`Preparation Hub`)**
   - Full CRUD preparation records linked to job applications, organized by company and job role.
   - Categories: `Technical Round`, `HR Round`, `Coding Round`, `Managerial Round`, `General Preparation`.
   - Stores questions, personal answers/prep points, notes, interview experiences, interviewer feedback, dates, and rounds.

5. **Application Activity History**
   - Automatically records `APPLICATION_CREATED`, `APPLICATION_UPDATED`, `STATUS_CHANGED`, `INTERVIEW_SCHEDULED`, `INTERVIEW_UPDATED`, `FOLLOWUP_ADDED`, `FOLLOWUP_COMPLETED`, `NOTES_UPDATED`, and `PREPARATION_ADDED`.
   - Displays recent activities on the Dashboard and complete chronological activity history with distinct icons on Application Details.

6. **Dashboard, Interview Tracker & Profile Settings**
   - Real-time KPIs, follow-up reminders, journey summary, monthly trend, and quick actions.
   - Dedicated Interview Tracker for rounds, meeting links, prep notes, and feedback.
   - Profile & Settings for candidate details and customizable default follow-up interval.

---

## Project Structure

```text
Opplyn/
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── constants/stages.js
│   │   ├── controllers/        # auth, application, followUp, interview, preparation, insights, activity, dashboard
│   │   ├── middleware/         # JWT auth & centralized error handler
│   │   ├── models/             # User, Application, FollowUp, Interview, Preparation, Activity
│   │   ├── routes/
│   │   ├── utils/              # activityLogger, followUpStatus
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/opplyn.test.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── components/         # Layout, Sidebar, Timeline, ActivityFeed, ApplicationModal, Badges, States
    │   ├── constants/stages.js
    │   ├── context/AuthContext.jsx
    │   ├── pages/              # Dashboard, Applications, ApplicationDetails, Interviews, FollowUps, PreparationHub, CareerInsights, Settings, Auth
    │   ├── services/api.js
    │   ├── utils/formatters.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    └── package.json
```

---

## Setup & Running Locally

### Prerequisites
- Node.js 18+ (tested with Node v24.14.0)
- MongoDB running locally (`mongodb://127.0.0.1:27017/opplyn`) or a MongoDB Atlas URI

### 1. Backend Setup
```bash
cd server
cp .env.example .env   # Configure MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

### 2. Frontend Setup
```bash
cd client
cp .env.example .env   # Optional if using Vite dev proxy to localhost:5000
npm install
npm run dev
```

Open `http://localhost:5173` in your browser, register an account, and start tracking applications.

### 3. Running Backend Tests
```bash
cd server
npm test
```

---

## API Endpoints

### Auth & Profile
- `POST /api/auth/register` — Create user account
- `POST /api/auth/login` — Authenticate user and issue JWT
- `GET /api/profile` — Get current user profile
- `PUT /api/profile` — Update profile and default follow-up interval

### Dashboard
- `GET /api/dashboard` — Aggregated KPIs, upcoming/overdue follow-ups, recent activities, journey summary, and monthly trend

### Applications & Timeline
- `GET /api/applications` — List applications (supports `search`, `status`, `priority`, `workMode`, `sort`)
- `GET /api/applications/:id` — Get application details + linked interviews, follow-ups, preparations, and chronological activities
- `POST /api/applications` — Create application and initial `statusHistory` + activity
- `PUT /api/applications/:id` — Update application; appends `statusHistory` and `STATUS_CHANGED` only when status changes
- `PATCH /api/applications/:id/timeline/:entryId` — Add or edit note on a specific timeline event
- `DELETE /api/applications/:id` — Delete application and linked records

### Follow-ups
- `GET /api/followups` — List follow-ups with computed `Upcoming` / `Due Today` / `Overdue` / `Completed` indicators
- `POST /api/followups` — Schedule follow-up reminder
- `PUT /api/followups/:id` — Update date, notes, or completion status
- `DELETE /api/followups/:id` — Delete follow-up

### Interviews
- `GET /api/interviews` — List scheduled interviews
- `POST /api/interviews` — Create interview linked to an application
- `PUT /api/interviews/:id` — Update interview details or feedback
- `DELETE /api/interviews/:id` — Delete interview

### Career Insights
- `GET /api/insights/overview` — Totals, conversion rates, status distribution, top roles, and company distribution (supports `startDate`, `endDate`)
- `GET /api/insights/monthly` — Monthly applications, interviews, and offers trend
- `GET /api/insights/conversion` — Stage-by-stage conversion funnel

### Interview Preparation
- `GET /api/preparation` — List preparation notes (supports `applicationId`, `category`, `search`)
- `GET /api/preparation/:id` — Get single preparation note
- `POST /api/preparation` — Create preparation note
- `PUT /api/preparation/:id` — Update preparation note
- `DELETE /api/preparation/:id` — Delete preparation note

### Activity History
- `GET /api/activities` — List recent user activities
- `GET /api/activities/:applicationId` — List chronological activities for a specific application

---

## Known Limitations
- **Email / Push Notifications:** Follow-up reminders are displayed in-app only; no automated emails or external push notifications are sent unless integrated later.
- **Database Required for Runtime:** Running the live Express server requires a reachable MongoDB instance (`MONGODB_URI`). Automated backend tests use `mongodb-memory-server` so they can run independently of a local `mongod` service.
- **Single-User Workspace Scope:** Authentication uses JWT per user; collaborative team sharing of applications is not part of the current scope.

---

## Screenshots

### My Applications
![My Applications](docs/screenshots/Screenshot%202026-12-20%20103023.png)

### Career Insights
![Career Insights](docs/screenshots/Screenshot%202026-12-20%20103052.png)

### Smart Follow-up Assistant
![Smart Follow-up Assistant](docs/screenshots/Screenshot%202026-12-20%20103115.png)

---

## AI Development Experience (Code0)

During development, I used the **Code0 VS Code Extension** to assist with planning, implementation, debugging, and testing:

1. **Integration Tests for Auth Enforcement & Cascade Deletion**
   - **How Code0 Helped:** Generated a structured plan and added two integration tests in `server/tests/opplyn.test.js` verifying `401` responses for unauthenticated `/api/applications` requests and follow-up cleanup when deleting an application.
   - **Independent Verification:** Reviewed the test assertions in `server/tests/opplyn.test.js` and ran `npm test` in `server/`, confirming all 7/7 tests passed.
   - **Final Outcome:** Automated regression coverage for JWT auth protection and delete-cascade behavior.

2. **[Fill in 2nd Code0 Task]**
   - **How Code0 Helped:** [Describe how Code0 assisted with this task.]
   - **Independent Verification:** [Describe how you tested or verified the result yourself.]
   - **Final Outcome:** [Describe the final working outcome.]

3. **[Fill in 3rd Code0 Task]**
   - **How Code0 Helped:** [Describe how Code0 assisted with this task.]
   - **Independent Verification:** [Describe how you tested or verified the result yourself.]
   - **Final Outcome:** [Describe the final working outcome.]
