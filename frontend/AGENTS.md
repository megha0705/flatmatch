# roomie. frontend rules

## Scope
- UI and UX work only. Never change backend behaviour or invent endpoints.
- Inspect the repo first. Follow the framework, styling approach, API client and
  folder structure already in use. Do not add new frameworks or heavy libraries.
- Before editing, write a short plan listing the files you will touch.
- If these rules conflict with the code, trust the code and tell me.

## Honesty rules (never break)
- Only auth, profile, preferences, matches, listings and room requests APIs exist.
  Chat, roommate pact, saved listings and other unbuilt features must be hidden or
  shown as a clearly disabled "Coming soon". They must never look functional.
  Only hosts can receive incoming room requests; seekers can send requests and
  track their outgoing request statuses.
- No hard-coded sample data, fake counts or fake badges in real code paths.
- The "Verified" badge means email ownership only. Label it "Email verified".
- Never show raw enum values (ANY, PRIVATE_ROOM, SEMI_FURNISHED, and so on).
  Always map them to friendly labels.
- Never show or request another user's email.

## API facts
- Listing search: GET /api/listings with city, locality, minRent, maxRent, roomType,
  furnishing, genderAllowed, availableBy, page, size (max 50), sort
  (newest | rent | available), direction. Response: content, page, size,
  totalElements, totalPages.
- Listing create: multipart/form-data, part "listing" (JSON) plus optional "photos".
  Max 10 photos, JPEG/PNG/WebP, 5 MB each.
- Profile: 404 on GET /api/profile/me means no profile yet, so show the profile form.
- Errors: 401 means log in again. Login 403 means the email is not verified.
  429 means too many attempts.
- Limits: title 120, description 2000, bio 1000, age 18-100, rent 1 to 1,000,000.
- Preferences: GET /api/preferences/me (404 means not set yet, so show the empty form)
  and PUT /api/preferences/me (creates or updates; the same body is returned).
  Fields: lookingFor (NEED_ROOM | HAVE_ROOM), sleepSchedule (EARLY_BIRD | NORMAL | NIGHT_OWL),
  cleanliness 1-5, noiseLevel 1-5, diet (VEG | EGG | NON_VEG | NO_PREFERENCE),
  smoking and drinking (YES | NO | OCCASIONAL), guests (NEVER | SOMETIMES | OFTEN),
  workMode (WFH | OFFICE | HYBRID), budgetMin and budgetMax (0 to 1,000,000 INR per month,
  max not below5 min), genderPreference (ANY | SAME_GENDER | MALE | FEMALE, defaults to ANY),
  moveInDate (optional, not in the past), dealBreakers (list, max 8, only these names:
  sleepSchedule, cleanliness, noiseLevel, diet, smoking, drinking, guests, workMode).
  A 400 on save returns a message in the response; show it to the user.

- Matches (seekers only): GET /api/matches?page=0&size=20 (size max 50) returns
  { content, page, size, totalElements, totalPages }, already ranked best first by the server.
  Do not re-sort or recompute scores on the client. GET /api/matches/{userId} returns one match.
  Each match: userId, name, age, occupation, organization, photoUrl, emailVerified,
  score (0-100), band (GREAT | GOOD | POSSIBLE), highlights[] (up to 3 strings), warnings[] (strings),
  factors[{label, percent 0-100, tone GOOD | NEUTRAL | WARNING, reason}], and
  listings[{id, title, locality, rentPerPerson, roomType, availableFrom, spotsAvailable, photoUrl}]
  (the host's rooms that fit the seeker's budget, cheapest first, at most 3).
  Errors: 400 with a message when the user has no profile ("Complete your profile first"),
  no habits ("Fill in your habits and budget first"), or is a host ("Matches are for people
  looking for a room..."). 404 on a single match means it no longer exists. Show the 400
  messages to the user and route them to the right screen.

- Room requests (authenticated):
  - POST /api/requests with { listingId, message? } sends a request as a seeker to the
    listing host. Returns 201 with id, listingId, listingTitle, senderId, senderName,
    senderPhotoUrl, senderAge, senderOccupation, senderEmailVerified, receiverId, message,
    status (PENDING | ACCEPTED | DECLINED | CANCELLED), createdAt, updatedAt, respondedAt.
  - PUT /api/requests/{id}/accept and PUT /api/requests/{id}/decline are host-only
    recipient actions on PENDING requests; both return the updated request.
  - GET /api/requests/incoming (hosts only) and GET /api/requests/outgoing (seekers track
    what they sent) accept page and size (max 50) and return the standard page shape.
  - Only hosts receive incoming requests. Seekers must not have an incoming request nav
    item; they only get request actions from a room detail page and sent status feedback.
  - Errors: 401 unauthenticated, 403 wrong mode/blocked/not recipient, 404 missing request
    or listing, 409 duplicate pending request or unavailable listing/non-pending update.
## Formatting
- Money: Intl en-IN, for example ₹1,50,000. Dates: "1 Dec 2026".
- Correct pluralisation ("1 spot open", "2 spots open").

## Quality bar (check before finishing)
- Loading, empty and error states exist for every data screen.
- Works at 390px, 768px and 1440px. Tap targets at least 44px.
- Keyboard accessible, visible focus, WCAG AA contrast, labels on inputs.
- Images lazy-loaded, with a placeholder when there is no photo.

## When done
- Summarise what changed, anything blocked by a missing backend feature, and any
  mismatch between the UI and these API facts.