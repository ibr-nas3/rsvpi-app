# WhatsApp bot is opt-in and for follow-ups only; invitations go out by tap-to-send

Invitations are never sent by the WhatsApp bot. The host sends each Contact's Personal Link from their own phone, using a message the admin prepares in the Contact's language and opens in WhatsApp. The bot only messages Contacts who ticked "send me reminders and updates on WhatsApp" on their Personal Link page. It sends reminders, Event changes and the day-before QR codes, and takes Accept/Decline for single-seat Invitations in chat. We chose this over a bot-first design because Meta's rules make cold bot invitations a poor fit. Meta requires opt-in that names the business before a business messages anyone. Invitations would likely be classed as marketing messages, which WhatsApp may silently cap per recipient. An unverified business can message only 250 unique people per 24 hours. A message from the couple's own number also lands better socially than one from an unfamiliar business account.

## Consequences

- The Personal Link page is the single source of truth for RSVPs. The bot hands off naming several Attendees, and editing an RSVP, to the page instead of duplicating the form in chat.
- Launch doesn't depend on Meta approving the business or its message templates. Tap-to-send covers everything the bot does, only more slowly, so the bot is a "Should".
- Each bot template is approved by Meta per language. Until a new language's template is approved, the English template plus the Personal Link is sent.
