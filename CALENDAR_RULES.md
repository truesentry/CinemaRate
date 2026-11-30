# Calendar Rules — CinemaRate Premiere Calendar

## Product Need and Scope

The calendar helps visitors discover upcoming film, series, and anime releases. It is a public release calendar, not a personal watch-history calendar. The existing optional `watchedOn` field remains a review detail and is not changed by this feature.

The first version uses an editorial event list in `public/release-data.js`. Each exact event links to a CinemaRate title page and cites the source used to verify the date. Dates are curated manually; this version does not scrape cinema or streaming sites and does not promise automatic updates.

## Event Fields

- `id`: stable unique event identifier.
- `titleId`: ID of a title in the CinemaRate catalog.
- `date`: ISO calendar date (`YYYY-MM-DD`) only when the exact day is confirmed.
- `month`: ISO calendar month (`YYYY-MM`) when only the month is confirmed. Do not invent a day or show it as a day event.
- `type`: `movie`, `series`, or `anime`, matching the catalog.
- `eventLabel`: Ukrainian user-facing event kind (cinema premiere, streaming premiere, season premiere, or Japanese broadcast premiere).
- `market`: `UA`, `WORLDWIDE`, `JP`, or `UNSPECIFIED`; the UI names the territory/platform clearly and does not imply availability when the source does not specify it.
- `platform`: optional cinema/streaming distributor name.
- `sourceUrl`: primary announcement or official distributor listing supporting the event.

An event must have either `date` or `month`, never both. The title ID must exist in `public/catalog-data.js`. An exact date must be a real Gregorian date. Unknown, tentative, or withdrawn dates must not be rendered as confirmed exact-day events.

## Date, Time, and Region Rules

- The calendar uses date-only events; it does not store times or time slots.
- Do not convert event dates through a JavaScript local timestamp. Parse the `YYYY-MM-DD` components as a calendar date so the day cannot shift by timezone.
- Use `Europe/Kyiv` only to determine which month is current and which day is “today”. Do not add a manual UTC offset.
- The default scope is Ukrainian cinema releases (`UA`) and streaming premieres where the source confirms worldwide availability (`WORLDWIDE`). If a streaming announcement does not specify territory, label it as unspecified rather than implying availability in Ukraine. Anime may also include a Japanese broadcast premiere (`JP`) when that is the confirmed release being presented; label it as Japan so it is not mistaken for a Ukrainian streaming date.
- Month-only announcements appear in a separate “День ще не оголошено” list for that month and do not occupy a calendar day.
- Past events remain navigable for months represented by the data. No past date is rejected because this is a release archive, not a booking flow.

## Availability, Conflicts, and UI States

There are no reservable slots, business hours, or booking conflicts in this product. If two or more titles release on the same date, show all of them; this is not a conflict.

The page provides month navigation, type filters, a Monday-first month grid, a selected-day detail list, and links to title pages. Required states are: month with events, month without events, selected date with multiple events, selected date without events, filtered month without matching events, and month-only announcements without an exact day.

## Validation and Boundary Review

Before rendering an event, validate its identifier, type, market, title link, source URL, and date precision. Reject malformed dates (including impossible dates such as February 30) and duplicate event IDs. Never infer an exact day from a month-only release window.

Manual boundary review:

- Navigate across December–January and verify the year changes correctly.
- Render February in leap and non-leap years; verify the number and weekday of days.
- Verify the first and last days of a month and Monday-first leading/trailing cells.
- Select a date with no events and a date with multiple same-day events.
- Apply each type filter and clear it; verify event counts and selected-day details update together.
- Verify month-only events do not appear in day cells.
- Verify a date-only event displays the same date in Kyiv and another browser timezone.
- Follow each seeded event to an existing title page; links must not lead to a missing title.

## Implementation Plan

1. Add the release rules and curated event data with primary-source links.
2. Add the premiere calendar section and responsive month/day interactions to the home page.
3. Add matching upcoming title records to the catalog so every event opens a title profile.
4. Review the happy path, date boundaries, filters, empty states, and event-to-title links without changing unrelated review behavior.
