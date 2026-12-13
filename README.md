# StudySprint — Smart Student Study Planner & Performance Tracker

> *"Make every hour count. Study smarter. Track progress. Improve consistently."*

**Demo application — use fictional study data only.**

---

## 1. Project Overview

**StudySprint** is a browser-based study planning and performance-tracking web application built for the **IAIB Ignite AI Buildathon 2026 (Screening Round)**.

It helps school and college students record study sessions, visualize hours spent per subject and daily rhythm, track weekly study-hour goals over a rolling seven-day window, maintain a consecutive revision streak, run timestamp-accurate Pomodoro focus blocks, track upcoming exam countdowns, and receive transparent rule-based alerts—without requiring any account, login, backend server, or external API.

---

## 2. Problem Statement & Intended User

Students frequently lose visibility into three everyday study questions:

1. *How many hours did I actually study over the last 7 days, and how was that time split across subjects?*
2. *Which subject currently feels weakest based on my own 1–5 confidence ratings rather than just total hours logged?*
3. *Which subjects have I unintentionally left unstudied for 3 or more days, how close is my next exam, and how far am I from my weekly study target?*

StudySprint is built for school learners, board/entrance-exam students, and self-learners who want a calm, responsive study tracker that opens immediately in any browser on mobile or desktop.

---

## 3. Core Features (F1–F6) & All Three Bonus Features

| Requirement | Where in StudySprint | What It Does |
| :--- | :--- | :--- |
| **F1 — Add a Study Entry** | **Study Sessions** (`Add session` / `Log` CTA) | Captures local calendar date (rejects invalid or future dates), subject (quick picks or custom entry with whitespace/case normalization), topic, whole study minutes (`1–1440`), and `1–5` confidence rating with clear inline validation messages. |
| **F2 — Saved History** | **History** | Persists all sessions in browser `localStorage` with stable unique IDs (`entry-...`). Displays entries newest-first with deterministic sorting, distinguishes fictional sample entries from user-entered records, and survives page refreshes, navigation, and theme switches. |
| **F3 — Edit & Delete** | **History** & **Overview** | Edit opens a pre-filled modal that validates updates on the same record ID; Cancel preserves the original entry. Delete uses an explicit confirmation modal before removing only the selected entry. All KPIs, charts, streak, and alerts recalculate immediately. |
| **F4 — Filter & Search** | **History** | Combines subject dropdown, inclusive start/end date range (with inverted-date validation), and trimmed case-insensitive search across subject and topic using non-destructive AND logic, with a zero-match empty state and one-click **Clear** button. |
| **F5 — Weekly Goal & Dashboard** | **Overview**, **Goals**, **Analytics** | Configures a weekly study-hour goal (`> 0` up to `112` hours) stored locally. Shows hours studied over the **rolling 7-day window (today + 6 prior local calendar days, inclusive)**, readable **Hours by subject** bar chart (visible directly on Overview), 7-day daily activity chart, weakest subject by lowest confidence, and accurate progress ring/bar (handling empty data and `0` goals safely). |
| **F6 — Two Dynamic Smart Alerts** | **Smart Insights** & **Overview** | Transparent local rules that update live after every add, edit, delete, or goal change: (1) **Date-based revision reminders** flagging any recorded subject with `>= 3` local calendar days since its latest completed session, and (2) **Weekly goal progress** reporting exact remaining or exceeded time against the rolling 7-day goal. |
| **Bonus 1 — Revision Streak** | **Overview**, **Goals**, **Opening Preview** | Dedicated **Revision Streak Card** with flame icon, current consecutive-day streak, longest historical streak, total active days, dynamic motivational message, and interactive **14-day local activity calendar**. Uses existing `StudyEntry` history as the sole source of truth, merges multiple sessions per day into one active day, retains yesterday's streak until logged today, and handles month/year/leap-year boundaries cleanly. |
| **Bonus 2 — Focus Timer** | **Focus Timer** (+ live TopBar indicator) | Fully functional Pomodoro timer with default **25m focus / 5m short break / 15m long break**, customizable durations with validation, Start/Pause/Resume/Reset controls, circular progress ring, optional Web Audio completion chime, and **timestamp-based remaining-time calculation** (`endTimestampMs - nowMs`) so background tabs and browser refreshes never skew countdowns. Never auto-creates fake study entries; offers an explicit **Record as study entry** handoff that prefills the validated study form with completed minutes. |
| **Bonus 3 — Exam Countdown** | **Exam Countdown** & **Overview Card** | Add, edit, and delete exams with confirmation modal, capturing exam name, subject, local calendar exam date, configurable reminder window (`0–90` days), and optional notes. Uses exact local calendar date math, highlights the nearest upcoming exam on both Overview and Exam Countdown, lists upcoming exams chronologically, and cleanly separates exam-day (`TODAY`) and passed exams. |

### Design & Workspace Controls
- **Midnight Navy & Midnight-Purple Glassmorphism**: Premium dark workspace (`Midnight dark`, default) with electric violet and cyan gradients, frosted-glass dashboard cards with subtle luminous borders (plus solid-surface CSS fallbacks), selective glows on key metrics/goal/streak/exam alerts, and an optional **Light editorial** or **System preference** mode in **Settings**.
- **Skippable Opening Experience**: First-run full-viewport welcome preview showing live 7-day study metrics and active revision streak, with options to enter immediately, skip, or replay anytime from **Settings**.
- **Official StudySprint Icon**: Served locally from `public/assets/aistudio/image_bda4aa95.png` across the browser favicon, Opening Experience, Sidebar, Mobile Drawer, Top Bar, and Settings.

---

## 4. Browser-Local Persistence & Privacy

StudySprint runs **100% client-side** in the browser with **no login, no sign-up, no user accounts, no backend server, no external database, no cloud sync, no analytics beacons, and no API keys or secrets**.

- **Storage keys (`window.localStorage`)**:
  - `studysprint_v1_entries` — JSON array of saved study sessions (`id`, `date`, `subject`, `topic`, `minutes`, `confidence`, `createdAt`, optional `updatedAt`, `isSample`).
  - `studysprint_v1_settings` — JSON object storing `weeklyGoalHours` and `subjectSuggestions`.
  - `studysprint_v1_initialized` — First-run initialization flag so intentionally cleared sample records are not re-inserted on refresh.
  - `studysprint_v1_focus_settings` — Custom Focus Timer durations and sound preference (isolated from study history).
  - `studysprint_v1_focus_state` — Active Focus Timer mode, status, remaining milliseconds, and end timestamp (isolated from study history).
  - `studysprint_v1_exams` / `studysprint_v1_exams_initialized` — Upcoming and passed Exam Countdown schedules (isolated from study history).
  - `studysprint_v1_theme` — Appearance preference (`light`, `dark`, or `system`).
  - `studysprint_v1_onboarding_seen` — Remembers when the Opening Experience has been dismissed.
- **Corruption & availability recovery**: Stored JSON is validated and normalized on load. Corrupted JSON is backed up locally (`studysprint_v1_corrupt_entries_backup`, `studysprint_v1_corrupt_settings_backup`, `studysprint_v1_corrupt_exams_backup`) and surfaced via a recovery notice instead of crashing. If `localStorage` is unavailable, StudySprint falls back gracefully in memory with a notice.
- **Fictional data only**: Seeded sessions and sample exams are strictly fictional examples anchored relative to today's local date. Never enter real personal details (school name, address, phone number, email, or passwords).

---

## 5. How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start local development server (port 3000)
npm run dev

# 3. Run TypeScript static type-checking
npm run lint

# 4. Build static production bundle (dist/)
npm run build

# 5. Preview production build locally
npm run preview

# 6. Run automated core logic, rolling 7-day math, streak, focus timer, exam countdown & storage tests
npx tsx src/utils/__tests__/verifyLogic.ts
```

---

## 6. Deployment Readiness (Static Hosting)

StudySprint compiles to a static client-side bundle in `dist/` with **no backend runtime, no database, and no secrets**:

- **Build command**: `npm run build`
- **Output directory**: `dist`
- **Verification**: Open your live URL in a **private/incognito window** to confirm it loads immediately without login and retains newly added study entries, custom focus durations, and exams after a browser refresh.

---

## 7. Project Structure

```text
public/assets/aistudio/
└── image_bda4aa95.png              # Official StudySprint brand icon

src/
├── types/study.ts                  # TypeScript interfaces for sessions, streaks, Focus Timer & Exam Countdown
├── utils/
│   ├── dateUtils.ts                # Local YYYY-MM-DD helpers & rolling 7-day calendar math
│   ├── validation.ts               # Centralized F1/F3/F4/F5 input validation
│   ├── analytics.ts                # Totals, subject stats, weakest subject, Revision Streak & F6 alerts
│   ├── focusTimer.ts               # Timestamp-accurate Focus Timer engine, validation, storage & chime
│   ├── exams.ts                    # Exam Countdown validation, local-date math, sorting & storage
│   ├── sampleData.ts               # Relative-dated fictional sample study sessions
│   ├── storage.ts                  # Versioned localStorage persistence & corruption recovery
│   └── __tests__/verifyLogic.ts    # 31 automated unit tests covering F1–F6 and all 3 bonus features
├── hooks/
│   ├── useStudyData.ts             # Core study state hook synchronized with localStorage
│   ├── useFocusTimer.ts            # App-level Focus Timer hook with visibilitychange timestamp sync
│   ├── useExams.ts                 # Exam Countdown CRUD & derived chronological countdown hook
│   └── useAppearance.ts            # Local theme mode & skippable opening experience state
├── components/
│   ├── Onboarding/                 # Full-viewport OpeningExperience preview
│   ├── Streak/                     # RevisionStreakCard with flame, current/longest streak & 14-day calendar
│   ├── Exams/                      # ExamCountdownCard overview spotlight & upcoming queue
│   ├── Layout/                     # Collapsible frosted Sidebar, mobile drawer, bottom bar & TopBar
│   ├── UI/                         # StudySprintLogo, Toast, ConfirmModal, EmptyState, ConfidenceControl
│   ├── Sessions/                   # Reusable StudyEntryForm (with Focus handoff) & EditEntryModal
│   └── Charts/                     # SubjectBarChart, DailyActivityChart, ConfidenceChart, GoalProgressRing
└── pages/                          # Overview, StudySessions, FocusTimer, Exams, History, Analytics, Goals, Insights, Settings
```

---

## 8. Technology Stack, Libraries & Licence Notices

### Libraries Actively Used by StudySprint (`package.json`)

| Package | Version | Role | Licence |
| :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `^19.0.1` | Component UI and state hooks | MIT |
| `lucide-react` | `^0.546.0` | Interface icons | ISC |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.3` | Utility-first styling & dual-theme CSS tokens | MIT |
| `vite` | `^8.3.0` | Development server and static production bundler | MIT |
| `@vitejs/plugin-react` | `^6.1.1` | React JSX transform & Vite integration | MIT |
| `typescript` | `^7.0.2` | Static type checking (`npm run lint`) | Apache-2.0 |
| `tsx` | `^4.21.0` | Runs `src/utils/__tests__/verifyLogic.ts` locally | MIT |

### Additional Template Packages Listed in `package.json` (Not Imported at Runtime)
The starter workspace template also lists `@google/genai`, `express`, `dotenv`, `motion`, `autoprefixer`, `esbuild`, `@types/express`, `@types/node`, `@types/react`, and `@types/react-dom`. None of `@google/genai`, `express`, `dotenv`, or `motion` are imported or called in StudySprint's source code.

### Fonts & Visual Assets
- **Typography**: `Fraunces`, `Plus Jakarta Sans`, and `JetBrains Mono` loaded via Google Fonts (SIL Open Font License 1.1).
- **Licences**: All third-party packages remain subject to their respective MIT, ISC, Apache-2.0, and OFL-1.1 licences.

---

## 9. AI Tools Used (Transparency Disclosure)

In accordance with IAIB Ignite AI Buildathon 2026 rules:

- **Google AI Studio Build** was used to generate, refine, audit, and verify StudySprint's React, TypeScript, Tailwind CSS code, automated verification tests, and documentation.
- *(Before final submission, also list any other AI tool you used for planning, brainstorming, or drafting prompts.)*
- **No runtime AI APIs** are called by StudySprint; all analytics, streaks, focus timer state, exam countdowns, and smart alerts execute locally using deterministic JavaScript rules.

---

## 10. Screenshots (Fictional Data Only)

*Capture and commit screenshots of your live app using only fictional sample data before final submission:*

- [ ] `docs/screenshots/01-opening-experience.png` — Opening Experience with live 7-day preview & active revision streak
- [ ] `docs/screenshots/02-overview-desktop.png` — Desktop Overview (Hours by subject chart, Goal ring, Revision Streak card, Exam Countdown card, Weakest subject, Smart alerts)
- [ ] `docs/screenshots/03-focus-timer.png` — Focus Timer with circular progress ring, mode switcher, and custom duration controls
- [ ] `docs/screenshots/04-exam-countdown.png` — Exam Countdown page with nearest exam summary, validated form, and chronological schedule
- [ ] `docs/screenshots/05-history-filters-edit.png` — History page with combined Subject + Search + Date Range filters and Edit/Delete actions
- [ ] `docs/screenshots/06-mobile-responsive.png` — Mobile viewport (`375px` width) in Midnight Dark mode

---

## 11. Known Limitations

- **Single-browser persistence**: Records, focus timer settings, and exam countdowns stay in the local browser profile's `localStorage` and do not sync across devices or private windows.
- **No JSON/CSV export yet**: Study history cannot currently be exported to or imported from a file.
- **Device clock dependency**: Rolling 7-day windows, study streak continuity, exam countdown days, and future-date rejection rely on the user's local device calendar date.
- **Automated vs. Manual Verification**: Core date math, validation, rolling 7-day analytics, revision streak & 14-day calendar math, focus timer timestamp & persistence engine, exam countdown math & recovery, smart alerts, and `localStorage` recovery are covered by 31 automated unit tests (`verifyLogic.ts`); live browser refresh persistence and physical mobile viewport rendering should be spot-checked manually before final submission.
