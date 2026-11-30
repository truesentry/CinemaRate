# CinemaRate notifications

## Product event

Notify a user when a producer or administrator adds the first trailer to a title they have reviewed. Removing a trailer does not create a notification. Replacing an existing trailer does not create another notification.

## Delivery and recipient

- Channel: in-app notification center only; no email, push provider, polling, or real-time service.
- Timing: immediately after a successful first trailer save.
- Recipient: distinct account IDs that own at least one review whose title matches the updated catalog item. The trailer editor is not notified about their own change.
- The event is committed only after the trailer URL is durably saved. Notification creation is idempotent by event key and recipient.
- A notification stores recipient ID, title ID, event key, short message, creation time, and read time. It never copies review text or rating.

## Access and user actions

- Every notification API requires a session and returns or mutates only records whose recipient ID equals that session's user ID.
- The action opens the public title page. The link does not grant access to private reviews or bypass title permissions.
- Users can mark one notification read or mark all their notifications read. Read state persists across reloads; unread count is derived from records.
- Empty state, loading/error retry, and unauthorized session behavior are shown in the profile notification center.

## Negative and boundary cases

- Wrong event/status, failed trailer save, trailer removal, or replacement: no notification.
- Duplicate review by one user, repeated save, or retried event: at most one notification per user and title event.
- Another user's API request cannot list or mutate this user's notifications; unknown notification IDs return not found.
- No matching reviewers: save trailer normally and create no notifications.
