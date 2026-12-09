# CinemaRate notifications

## Product events

Automatically notify users who saved a title before the earliest confirmed day in its release calendar. Users can also subscribe to individual events in the calendar. When the same event qualifies both ways, it produces one message. Users who save a title after its release do not get a retroactive alert.

A first trailer goes to people who saved or reviewed the title. Adding, moving, or removing an upcoming release can notify people who saved the title or subscribed to the affected event. An editor does not receive a trailer or calendar change notification for their own edit.

Administrators may publish a site announcement in Ukrainian and English under **Керування → Оновлення сайту**. Each account registered at publication gets one message. Retrying the same submission does not publish the announcement again.

## Delivery and recipient

- Channel: in-app notification center only; no email or operating-system browser push. Open site pages check for new messages every 45 seconds while the account is signed in.
- The server checks dates in Europe/Kyiv on startup, every minute, and when an account opens its inbox. A notification already delivered stays in the recipient's history after removing a title or subscription.
- Only an exact day can trigger a release notification. An updated month without a day can appear in a calendar change notification.
- Records store the recipient, event key, localized message, creation time and read state. A title ID links a message to a title. Site announcements display their full text in the inbox.

## Access and user actions

- Reading and marking notifications requires a session and is limited to the recipient. Publishing a site announcement requires the administrator role.
- The action opens the public title page. The link does not grant access to private reviews or bypass title permissions.
- Users can mark one notification read or mark all their notifications read. Read state persists across reloads; unread count is derived from records.
- The header bell shows the unread count, the message list, and a short in-page toast for new messages. The profile keeps the full notification center.
- Release subscriptions are private. They can be created for an existing event with an exact date and removed if the date later changes or the event is removed.
- Empty state, loading/error retry, and unauthorized session behavior are shown in the profile notification center.

## Negative and boundary cases

- Wrong event/status, failed trailer save, trailer removal, or replacement: no notification.
- Duplicate review by one user, repeated save, or retried event: at most one notification per user and title event.
- Another user's API request cannot list or mutate this user's notifications; unknown notification IDs return not found.
- If nobody saved or reviewed the title, the first trailer saves without creating a notification.
- A release with no exact date or a date in the future creates no reminder yet.
