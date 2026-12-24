# Data retention

This describes how long Campaura keeps data today and how it is removed. It covers the Supabase project, the app and the edge functions.

## While an account is active

Personal data is kept for as long as the account exists. Nothing is deleted on a schedule yet. Before the pilot expands beyond one school, add scheduled clean-up for the items under "Planned" below.

| Data | Kept |
| --- | --- |
| Profile, wellbeing settings, class schedule, tasks | Until the user changes it or deletes their account |
| Mood check-ins and their summaries | Until the account is deleted |
| Automatic alerts, self-reported concerns, RA notes | Until the account is deleted (alerts can be resolved but are not removed) |
| Group memberships and messages | Until the user leaves, the group is deleted, or the account is deleted |
| Event RSVPs | Until the account is deleted |
| Push token | Until sign-out, account deletion, or Expo reports the device as unregistered |
| AI assistant | The latest conversation is stored in `ai_chat_sessions` so it is still there next time the assistant opens. A per-day message count (`ai_usage`) is also kept, for rate limiting. Sessions are included in exports and deleted with the account |
| Hall board, quiet-hours notes, blocks, shout-outs | Until the account is deleted. A shout-out's words are hidden from the named student until they agree to read it |

Messages sent to the AI assistant go to OpenAI to generate a reply and are subject to OpenAI's API data policy. They are not used for training. If the user has personalized suggestions turned on, a summary of their recent check-ins is included.

## Account deletion

Users can delete their account in Profile → Privacy & data → Delete my account. The `delete-account` edge function deletes the auth user. The database then cascades:

- **Deleted:** profile, preferences, mood check-ins and summaries, class schedule, tasks, RSVPs, group memberships, push tokens, AI usage counts, assistant conversations, hall-board posts, quiet-hours notes, blocks, and all alerts, concerns and RA notes *about* them. Shout-outs they received stay, with their name removed.
- **Deleted for staff:** their duty shifts, rounds log, work orders they reported, recognitions they sent, and the RA notes they wrote. If a school needs RA notes to outlive the RA's account, change `ra_notes.ra_id` to `ON DELETE SET NULL` before the pilot.
- **Kept but unlinked from them:** announcements, events, campus places and groups they created, group chat messages they sent, recognitions they received, and automatic alerts that were assigned to them as RA. Their name no longer appears next to these.
- **Removed from storage:** event posters they uploaded that no remaining event uses.

Deletion is immediate and cannot be undone. Supabase's point-in-time backups keep deleted rows for the backup window of the project's plan (7 days on Pro) before they expire.

## Data export

Users can download their own data as JSON in Profile → Privacy & data → Download my data. The export covers their profile, preferences, check-ins, schedule, tasks, RSVPs, group memberships and messages.

## Planned before wider rollout

- Delete check-ins, summaries and resolved alerts older than an agreed period (for example, 1 year after the resident leaves housing) with a `pg_cron` job.
- Delete accounts with no sign-in for 18 months, after an email warning.
- Purge `ai_usage` rows older than 90 days.
- Record the agreed periods in each school's data agreement and update this document.
