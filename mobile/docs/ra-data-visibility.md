# Who can see a resident's wellbeing data

Campaura is a residence-life app, and residents' check-ins are visible to the staff responsible for them. This document states exactly who can see what. It is enforced by row-level security in the database (migrations 0007, 0009, 0011), not by the app's screens, so it holds even if someone calls the API directly.

Staff roles: **RA** and **CA** are front-line staff. **CC** (Community Coordinator) and **admin** are supervisors.

## What staff can see

| Data | The resident | Their linked RA/CA | CC | School admin | Other students |
| --- | --- | --- | --- | --- | --- |
| Profile (name, email, hall, floor, room) | Yes | Yes | Yes | Yes | Name, hall and role only (shown in chats and RA cards) |
| Mood check-ins (emotion, intensity, note) and their daily/weekly/monthly summaries | Yes | Yes | Aggregates only | Yes | No |
| Automatic wellbeing alerts | No | Yes | Aggregates only | Yes | No |
| Concerns a resident reports about themselves | Yes | Yes | Aggregates only | Yes | No |
| RA notes about the resident | No | Notes they wrote | No | Yes | No |
| Class schedule, Focus Sort tasks, wellbeing settings | Yes | No | No | No | No |
| AI assistant conversations | Not stored | No | No | No | No |

- **Linked RA/CA** means the staff member whose referral code the resident entered (`users.assigned_ra_id`). An RA sees only residents linked to them, not everyone in their hall.
- **School admin** means a user with the `admin` role at the same school. Admins at one school can never see another school's residents.
- **Aggregates only** means the dashboard numbers computed in the database (`get_staff_dashboard_stats`, `get_resident_mood_trend`): counts, check-in volume, average intensity per day, and the most-logged emotions across the school. CCs cannot open an individual resident's check-ins.
- Group chat messages are visible to members of that group. Announcements and events are visible to their audience.

## Automatic alerts

A check-in creates a private alert for the resident's linked RA when the resident logs **Sadness, Fear or Anger at intensity 7 or higher**. There is at most one open automatic alert per resident per 24 hours. A stronger check-in that day raises the existing alert's severity. Severity is low at 7, medium at 8, and high at 9–10. Alerts are for follow-up only. They are not monitored around the clock, which is why the app always shows crisis lines (988 and 911) on the Support screen.

## What residents are told

The app explains this in Wellbeing settings ("Who can see your check-ins") and in Profile → Privacy & data. Both say that the RA and housing admins can see check-ins, explain when an alert is sent, and say that other students never see check-ins.

## Changing this policy

Any change to who can read `mood_logs`, the mood summary tables, `resident_flags` or `ra_notes` must update this document and the in-app copy in `WellbeingSettingsScreen.tsx` and `PrivacyDataScreen.tsx` in the same change.
