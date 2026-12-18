Feature 1: Location and radius setup
- After signup, ask whether the user is looking for a room or has one.
- Seekers pick a location and a radius, such as 2, 5 or 10 km.
- Hosts pin where the flat is.
- Allow skipping with a default city, and let users change it anytime.
- Store latitude, longitude and radiusKm. Filter with a bounding box, then check the exact distance with the Haversine formula, before pagination.
- Never show anyone's exact pin to other users.
Done when: a seeker sees only listings inside their radius, with correct page counts.
