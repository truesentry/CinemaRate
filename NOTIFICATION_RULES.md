# CinemaRate notifications

## Product events

Notify a user when a producer or administrator adds the first trailer to a title they have reviewed. Removing a trailer does not create a notification. Replacing an existing trailer does not create another notification.

Users can subscribe to an exact dated release from the release calendar. The service creates one in-app notification on or after that release date, using the Europe/Kyiv calendar date. A month-only event is not eligible. Removing a subscription prevents future reminders; a notification already created stays in the user's history.

## Delivery and recipient

- Channel: in-app notification center only; no email or operating-system browser push. Open site pages check for new messages every 45 seconds while the account is signed in.
- Timing: immediately after a successful first trailer save.
- Recipient: distinct account IDs that own at least one review whose title matches the updated catalog item. The trailer editor is not notified about their own change.
- A trailer notification is created only after the URL is saved. Release reminders are checked when a signed-in page loads notifications, on or after the subscribed date. Both are idempotent by event key and recipient.
- A notification stores recipient ID, title ID, event key, short message, creation time, and read time. It never copies review text or rating.

## Access and user actions

- Every notification API requires a session and returns or mutates only records whose recipient ID equals that session's user ID.
- The action opens the public title page. The link does not grant access to private reviews or bypass title permissions.
- Users can mark one notification read or mark all their notifications read. Read state persists across reloads; unread count is derived from records.
- The header bell shows the unread count, the message list, and a short in-page toast for new messages. The profile keeps the full notification center.
- Release subscriptions are private to their owner and can be created or removed only for an existing event with an exact date.
- Empty state, loading/error retry, and unauthorized session behavior are shown in the profile notification center.

## Negative and boundary cases

- Wrong event/status, failed trailer save, trailer removal, or replacement: no notification.
- Duplicate review by one user, repeated save, or retried event: at most one notification per user and title event.
- Another user's API request cannot list or mutate this user's notifications; unknown notification IDs return not found.
- No matching reviewers: save trailer normally and create no notifications.
- A release with no exact date or a date in the future creates no reminder yet.
