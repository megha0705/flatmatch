# Location work progress

## Step 5 — Role-specific location UI (done)
- Location UI now reads saved mode from backend (`preferences.lookingFor` / `locationSetup.lookingFor`) with no hard-coded seeker default.
- Onboarding: mode is chosen once via `PUT /api/preferences/me/looking-for`; no "Change role" control inside location setup and no role in skip/location payloads.
- Location payloads are role-specific: seekers send city/search center + radius (`2/5/10`); hosts send flat location without `radiusKm`.
- Profile location editor role toggle removed; discover radius controls and search pin are seeker-only; legacy seeker radii remain visible and usable until a preset is chosen.
- Preferences screen reads mode from backend and refreshes location setup from backend after saving; `cd frontend && npm run build` passed.
- Still left: step 6 simplified search/preview map picker, then step 7 backend tests.

## Step 6 — Simplified search-and-preview maps (done)
- Reused the existing authenticated Nominatim proxy (`GET /api/geocoding/search?q=...`) from step 4 and added `frontend/src/api/geocoding.js`.
- Replaced the draggable map picker with a submit-only city/area search form, result picker, read-only preview map and "Use current location" in `LocationRadiusPicker.jsx`; applied it to onboarding, discover search area, profile location/workplace, and listing flat marking.
- Added a read-only preview marker to `LeafletMap.jsx`; search, result and geolocation errors have accessible status/alert text and 44px targets.
- `cd frontend && npm run build` and `cd backend && ./mvnw -q -DskipTests test-compile` passed.
- Still left: step 7 backend test coverage for role constraints, mode immutability, separated storage, seeker listing rejection, privacy responses, and radius pagination counts.

## Step 7 — Backend coverage (done)
- Extended `LocationServiceTest` to assert location writes/skips preserve the saved mode and the other role's stored location, plus seeker/host role constraints.
- Added an explicit radius pagination-count test in `RadiusFilteringAndPrivacyTest` covering separated seeker storage and non-owner privacy.
- Existing `ListingModePermissionTest`, `ListingPrivacyTest`, `PreferencesServiceModeTest`, and `UserLocationResolverTest` cover seeker listing rejection, privacy responses, mode persistence, and effective-mode resolution.
- Frontend tests were not added because the frontend has no test runner/script configured.
- `cd backend && ./mvnw -q -DskipTests test-compile` passed; runtime tests could not be executed in this environment.
