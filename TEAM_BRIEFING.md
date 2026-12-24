# Campaura team brief

Branch: `cn-vision`

## What this branch is

`cn-vision` is the pivot from AuraWheel, a general wellness app, to Campaura: a residence-hall app. KSU is the first pilot. The app is already multi-school. Each school's data is separated in the database. KSU names, links, and phone numbers live in that school's data, not in the app code.

## Who we are building for

Three people at the same school:

- **Residents** live in a hall, on a floor, with an RA.
- **RAs and housing staff** post, run duty, and use staff tools.
- **Students who do not live on campus** still belong to the school. They get events, groups, chat, the map, resources, schedule, and wellbeing. They do not get hall, floor, or RA features.

## Where we started

The branch already had the pilot core:

- Sign-up, school and hall onboarding, RA referral codes, class schedule
- Home, announcements, events with RSVP, groups with approval, live group chat
- Campus map, resources, check-in, calming activities, AI assistant with a usage cap
- Push for new announcements and events
- Privacy export and account deletion
- Staff: announcements, events, group approval, RA monitor, duty log, incident notes, internal maintenance notes, recognition

We also cleaned the product up for a real pilot: typed data layer, multi-school security, CI, accessibility, TestFlight/EAS setup, and data-retention docs.

## What we added on this branch, most recently

### School identity, without logos

Students can opt into their school's colors. KSU is gold and black. The default Campaura look stays the same. We are not using school logos yet. KSU needs licensing approval, and Apple's guideline 5.2.1 is in play. Until a school gives us an approved logo, the app shows initials. Switch thumbs were also fixed so they stay visible in every theme.

### Student experience

The jobs came from what students and RAs actually asked for: know what is happening in the hall tonight, find the official way to start a repair, live with the people next door, not be alone, and find the boring campus facts.

What shipped:

1. **Official repair links.** Resources shows that school's work-order page, laundry help, and the hall's after-hours number. Campaura does not file or track the request. Housing and facilities never receive anything from this app.
2. **Hall pulse on Home.** Next event, a staff hall note, and whether the RA is on duty.
3. **Group chat push**, using the existing preference, with a quiet-hours mute so a floor chat does not ping at 2 a.m.
4. **Edit and cancel** for announcements and events, plus floor targeting.
5. **Hall board.** Residents only. Low-pressure posts like "dinner at 6," with report and block.
6. **Quiet-hours note.** A resident can tell the RA on duty that a neighbor is too loud, without texting a personal phone. The neighbor does not see who sent it. It is not a conduct write-up.
7. **Study matches.** Any student at the school can opt in and see other opted-in students who share a course. Residents can filter to their hall. No photos.
8. **Shout-outs.** Staff can already write a note that names a student. The student sees it only after they agree. It is not a public awards board.
9. **Today on campus.** Dining hours, menu link, shuttle, laundry, after-hours, and staff hall notes. All stored per school. If a school has not filled in a link, the row is hidden.
10. **Also in this pass:** a 14-day move-in checklist for someone who just set a hall, an optional check-in note, and the latest AI conversation saved between sessions.

## Decisions we already made

These are worth saying out loud so the room does not reopen them by accident.

- **No in-app maintenance requests.** We cannot notify a school's operations team, so a request filed here would not reach the people who fix things.
- **No roommate agreement.** Dropped.
- **No Nutrislice scrape.** There is no official public API. Their terms forbid building an app on the undocumented feed without written permission. Until Nutrislice and that school's dining office agree in writing, we link out.
- **No KSU hard-coding.** Another school fills in its own URLs and numbers.
- **Leave out:** package tracking, campus-wide club directories, DMs, dating, roommate matching, expense splitting, school logos until approved, and a web staff dashboard. The mobile staff tools cover the pilot.

## Where this is going

The product direction is: **Campaura owns the hall, and links out to whatever system that school already uses** for work orders, laundry, dining, and shuttles.

### Before a demo or TestFlight

- Apply migration `0013` to the database the app is using, and redeploy `send-push`. Without that, the new screens have nothing to read.
- There is a live crash on Home: `Cannot read property 'split' of undefined`. Home formats the school's quiet-hours times. If `0013` is not on that database, those fields are missing and the screen errors. That is the first thing to fix or apply before anyone opens the app.
- Walk the three personas: resident, RA, and a student who does not live on campus.

### After that

- Which school fills in the link fields, and who owns that data
- Whether we pursue Nutrislice and dining-office permission, or stay link-only
- Logo licensing, if we want real marks later
- What "pilot success" looks like at KSU: residents opening Home at night, RAs using duty and hall notes, students actually finding the official repair path

## Close

We stopped being a general wellness app. Campaura is the hall's front door. The latest work makes that hall useful tonight, without pretending we run Housing, dining, or facilities.
