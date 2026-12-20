# Updated plan

## Revision — listing detail pin privacy and map UI
- The `GET /api/listings/{id}` detail endpoint returns the host's exact pin to any logged-in user.
- Search responses, cards, and every list endpoint continue to return only the stable approximate area, never exact coordinates.
- Seeker locations are still never returned to other users.
- Anonymous users never receive an exact pin.
- The existing authenticated Nominatim proxy adds reverse geocoding, keeps the same cache/rate limit/User-Agent, and search returns up to 5 results with display names and coordinates.
- No database migration or `application.properties` change is needed for this revision.

1. **Mode ownership, separated storage and Flyway migration**
   - Make the existing profile/preferences `lookingFor` the source of truth. Remove mode changes from the location endpoint; onboarding asks for a mode only when none exists and saves it through its own non-location operation.
   - Add new Flyway migration files only; do not edit any existing migration, including `V2__otp_attempts.sql`.
   - Add separate seeker storage (search center and radius) and host storage (flat location), and backfill existing users according to their effective current mode. Preserve city, coordinates, configured state and seeker radius, including legacy radii outside the new presets, so existing accounts keep working. Existing hosts receive their flat pin and no radius. Keep old columns in place during migration rather than destructively dropping them.
   - Add backend tests for mode resolution, legacy-data backfill and preserving existing users.
   - Check with `cd backend && ./mvnw -q -DskipTests test-compile`. Stop and wait.

2. **Backend enforcement and mode-specific validation**
   - Derive allowed fields from stored mode. Seekers can save only a city/search center and a radius in `{2, 5, 10}`. Hosts can save only their flat location and must receive a 400 if they send a radius.
   - Make skip defaults role-specific, with no host radius.
   - Require host mode for listing create/update so seekers cannot save a listing pin, and ensure search filtering uses only the seeker's separated search data.
   - Add tests for every allowed and rejected case, mode immutability through location endpoints, listing permissions and skip behavior.
   - Check with `cd backend && ./mvnw -q -DskipTests test-compile`. Stop and wait.

3. **Stable approximate neighborhoods and privacy**
   - Keep exact host pins server-side. Replace request-time obfuscation with a stable grid-cell representation for each listing, returning the same cell on every request with no random noise.
   - Never return a seeker's coordinates to other users. Exact coordinates remain available only to the owner for editing.
   - Add tests proving repeated responses are identical, other users never receive the exact pin, and seeker locations never appear in public responses.
   - Check with `cd backend && ./mvnw -q -DskipTests test-compile`. Stop and wait.

4. **Nominatim geocoding proxy**
   - Add a small authenticated backend proxy to OpenStreetMap Nominatim with an identifying User-Agent containing the application name and contact details.
   - Add bounded caching, rate limiting that respects Nominatim's request limits, input validation, timeouts and clear upstream error handling.
   - Do not touch `application.properties`; keep configuration in code or an existing configuration mechanism.
   - Add tests using a mocked upstream for the User-Agent, cache hits, rate limiting and failures.
   - Check with `cd backend && ./mvnw -q -DskipTests test-compile`. Stop and wait.

5. **Role-specific location UI**
   - Drive the UI from the saved mode. Remove the profile location toggle, onboarding role switching inside location setup and hard-coded seeker roles.
   - Seekers see city chips, 2/5/10 km radius choices and a search center. Hosts see only flat location controls and no radius.
   - Update onboarding, profile, discover and listing flows so they never send mode or fields belonging to the other role. Preserve legacy seeker radii until the user chooses a preset.
   - Check with `cd frontend && npm run build`. Stop and wait.

6. **Simplified search-and-preview maps**
   - Replace the large draggable picker with a city/area search form that calls the proxy only on submit, plus a small read-only preview map that updates after choosing a result.
   - Keep “Use current location” and apply the same picker to location setup, profile and host flat marking. Other users continue to see only the stable neighborhood area.
   - Ensure keyboard access, clear loading/error states and layouts at 390, 768 and 1440 px.
   - Check with `cd frontend && npm run build`. Stop and wait.
