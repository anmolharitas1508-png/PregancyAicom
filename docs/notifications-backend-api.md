# Notifications: backend API needed

**Status:** preferences and reminders below are proposed. Device-token registration and notification history/read
endpoints are available. The live spec was checked on 2026-12-22 at
`https://pregnancy-ai-backend-dev.vercel.app/openapi.json` (Pregnancy AI Platform API 0.1.0).

## What the app does today

The mobile app already schedules every notification on the phone with `@notifee/react-native`:

- **Preferences** are saved on the phone, per account, in the health-data store (`notificationPreferences`). They survive restarts.
- **History and read status** are saved on the phone, per account, and the Notifications screen syncs them with the server when available.
- **Preferences and reminders** do not sync to the server yet.

When these endpoints exist, the app will:

1. Sync notification history and read status to the server, so they follow the user across phones.
2. Register the FCM device token after sign-in and when FCM refreshes it, so the server can send pushes such as the AI weekly summary.

## Conventions (same as the existing API)

- **Auth:** `Authorization: Bearer <Firebase ID token>` (`HTTPBearer`). Every resource belongs to the signed-in user.
- **Paging:** lists return `{items, next_cursor, total}` and accept `cursor` and `limit`, as `GET /weights` does.
- **Times:** ISO 8601 in UTC. The client also sends its IANA time zone, so server-side schedules use local time.
- **Errors:** `422` uses `HTTPValidationError`, like the other endpoints.

## Notification types

`weekly_update`, `baby_development`, `milestone`, `trimester_change`, `due_date_countdown`, `appointment_reminder`, `scan_reminder`, `kick_count_reminder`, `medication_reminder`, `daily_tip`, `water_reminder`, `journal_reminder`, `personalized_tip`, `ai_weekly_summary`, `postpartum_check_in`

## Notification payload (push data and history items)

```json
{
  "notification_id": "smart-weekly_update-w17",
  "notification_type": "weekly_update",
  "title": "🎉 Welcome to week 17!",
  "body": "You've completed week 16. ...",
  "user_id": "<firebase uid>",
  "scheduled_at": "2026-12-15T03:30:00Z",
  "deep_link": "pregnancyai://PregnancyWeek",
  "read_status": "unread"
}
```

For FCM, send this object as the **data** message, with every value a string. Leave out the `notification` block: the app shows the notification itself, with lock-screen privacy (Android `VISIBILITY_PRIVATE`).

`deep_link` route names: `PregnancyWeek`, `Timeline`, `Home`, `Appointment`, `UltrasoundHistory`, `KickCounter`, `Medicines`, `WaterIntake`, `PregnancyJournal`, `HealthChat`.

## 1. Fetch notification preferences

`GET /notifications/preferences` returns `200` with a `NotificationPreferences` object:

```json
{
  "enabled": true,
  "timezone": "Asia/Kolkata",
  "categories": {
    "weeklyUpdate": true, "babyDevelopment": true, "milestones": true, "trimester": true,
    "countdown": true, "appointments": true, "scans": true, "medications": true,
    "kickCount": false, "dailyTip": true, "water": false, "journal": false,
    "personalizedTips": true, "weeklySummary": true
  },
  "times": { "updates": "09:00 AM", "dailyTip": "10:00 AM", "journal": "08:30 PM", "kickCount": "07:00 PM" },
  "waterTimes": ["10:00 AM", "02:00 PM", "06:00 PM"],
  "kickCountAdvised": false,
  "updatedAt": "2026-12-09T06:30:00Z"
}
```

If nothing has been saved, return the defaults above.

## 2. Save notification preferences

`PUT /notifications/preferences` takes the same body and returns `200` with the saved object.

- **Validation:** times use the `hh:mm AM|PM` format; `waterTimes` holds at most 4 entries.
- **Rule:** `kickCount` may be `true` only when `kickCountAdvised` is `true`.
- **Conflicts:** last write wins on `updatedAt`. The client keeps the newer copy.

## 3. Reminders (create, update, delete)

The server needs these to send reminders for appointments, scans and medicines through push.

| Method | Path | Body or result |
| --- | --- | --- |
| `GET` | `/reminders?type=&cursor=&limit=` | `ReminderPage` |
| `POST` | `/reminders` | `ReminderIn` → `201 ReminderOut` |
| `PATCH` | `/reminders/{reminder_id}` | partial `ReminderIn` → `200 ReminderOut` |
| `DELETE` | `/reminders/{reminder_id}` | `204` |

`ReminderIn`:

```json
{
  "type": "appointment_reminder | scan_reminder | medication_reminder | water_reminder | journal_reminder | kick_count_reminder",
  "source_id": "<appointment / medicine / scan id on the client>",
  "title": "Dr. Rao · Checkup",
  "event_at": "2026-12-20T04:30:00Z",
  "offsets_minutes": [1440, 60],
  "repeat": null,
  "timezone": "Asia/Kolkata",
  "active": true
}
```

For a repeating reminder, `repeat` looks like this:

```json
{ "frequency": "daily | weekly", "days_of_week": [1, 3], "time": "08:00 AM", "until": "2027-03-01" }
```

`ReminderOut` returns the same fields plus `id`, `created_at` and `updated_at`.

The server should:

- Skip disabled categories: check the user's preferences before sending.
- Never send twice: deduplicate on `(user_id, notification_id, scheduled_at)`.
- Send at most 2 engagement notifications a day. Reminders the user set up are exempt.

## 4. Fetch notification history

`GET /notifications?cursor=&limit=20&unread=false` returns the newest notifications, kept for 90 days:

```json
{
  "items": [
    {
      "id": "<notification uuid>",
      "kind": "weekly_update",
      "title": "Welcome to week 17",
      "body": "Your weekly update is ready.",
      "route": "PregnancyWeek",
      "created_at": "2026-12-22T10:12:36Z",
      "read": false
    }
  ],
  "next_cursor": null,
  "unread_count": 1
}
```

`limit` defaults to 20 (maximum 100). Send `next_cursor` as `cursor` for the next page. Set `unread=true` to list only unread notifications. `unread_count` is the badge count across all pages.

For badge updates without fetching a page, `GET /notifications/unread-count` returns `{"unread_count": n}`. This lightweight endpoint is not counted toward rate limits; the app polls it every 60 seconds while foregrounded and refreshes it on notification activity.

## 5. Mark notifications as read

| Request | Body | Result |
| --- | --- | --- |
| `POST /notifications/{notification_id}/read` | none | `200 NotificationOut` |
| `POST /notifications/read-all` | none | `200 {"unread_count": 0}` |
| `GET /notifications/unread-count` | none | `200 {"unread_count": n}` |

## 6. Register or update the FCM device token

`POST /devices` with this body:

```json
{ "token": "...", "kind": "token", "platform": "android | ios" }
```

It returns `200` with the device `id`. Repeating a registration updates the same token rather than adding a duplicate; if another account used the phone, ownership moves to the currently signed-in account.

- The app calls it after sign-in and whenever FCM refreshes the token. It stores the returned device ID locally (not the FCM token) and uses `DELETE /devices/{device_id}` on sign-out and before account deletion.
- Tokens are sent in a private API request and are never logged. The app removes the previous device registration when FCM provides a replacement token. The server must also delete tokens when FCM reports them as unregistered/invalid while sending.

For setup checks only, `POST /devices/test-push` sends a `Test notification` to every device belonging to the signed-in user and returns `{devices, sent, failed, removed}` counts. It takes no body and is not called automatically or exposed in the app UI.

## Server-side scheduler (for pushes)

**What to send.** Run every 15 minutes. For each user with notifications enabled, compute the due items from the pregnancy (`GET /pregnancies` due date), preferences and reminders. Use the same rules as the app's `src/notifications/notificationPlanner.js`:

- **Weekly items, at the update time:**
  - the weekly update on day 0 of each week, or the trimester change in weeks 14 and 28;
  - milestones on day 1 (weeks 20, 30, 37 and 39);
  - baby development on day 2;
  - the stage tip on day 4;
  - the AI weekly summary on day 6.
- **Countdown** at 200, 150, 100, 50, 30, 14, 7, 1 and 0 days left. Never daily.
- **Postpartum:** switch to weekly check-ins from 14 days after the due date, or from `postpartumStartDate`.

**AI weekly summary.** If an AI endpoint is added, it should produce the summary text. Keep it informational, with no diagnoses. It needs a "this does not replace your doctor's advice" footer.

**Coordination with the app.** If the server sends pushes, the app should stop scheduling those same types on the phone. Base this on a `server_managed_types` field in the preferences response, so the same notification is never sent twice.
