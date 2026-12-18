package flatmatch.flatmate_finder.migration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class LegacyLocationBackfillMigrationTest {

    private DataSource dataSource;
    private JdbcTemplate jdbc;

    @BeforeEach
    void setUp() {
        String database = "legacy_location_" + UUID.randomUUID().toString().replace("-", "");
        dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:" + database + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "sa",
                ""
        );
        jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("""
                CREATE TABLE users (
                    id UUID PRIMARY KEY,
                    looking_for VARCHAR(32),
                    location_city VARCHAR(100),
                    latitude DOUBLE PRECISION,
                    longitude DOUBLE PRECISION,
                    radius_km INTEGER,
                    location_configured BOOLEAN NOT NULL DEFAULT FALSE
                )
                """);
        jdbc.execute("""
                CREATE TABLE preferences (
                    user_id UUID PRIMARY KEY,
                    looking_for VARCHAR(32) NOT NULL
                )
                """);
    }

    @Test
    void backfillsSeekersAndHostsAndKeepsLegacyColumns() throws Exception {
        UUID seekerId = UUID.randomUUID();
        UUID hostId = UUID.randomUUID();
        insertLegacyUser(seekerId, "NEED_ROOM", "Pune", 18.5204, 73.8567, 7, true);
        insertPreference(seekerId, "NEED_ROOM");
        insertLegacyUser(hostId, "HAVE_ROOM", "Mumbai", 19.0760, 72.8777, 10, true);
        insertPreference(hostId, "HAVE_ROOM");

        runMigration();

        assertEquals("Pune", text(seekerId, "seeker_city"));
        assertEquals(18.5204, number(seekerId, "seeker_latitude"));
        assertEquals(73.8567, number(seekerId, "seeker_longitude"));
        assertEquals(7, number(seekerId, "seeker_radius_km").intValue());
        assertTrue(bool(seekerId, "seeker_location_configured"));
        assertNull(text(seekerId, "host_city"));
        assertFalse(bool(seekerId, "host_location_configured"));

        assertEquals("Mumbai", text(hostId, "host_city"));
        assertEquals(19.0760, number(hostId, "host_latitude"));
        assertEquals(72.8777, number(hostId, "host_longitude"));
        assertTrue(bool(hostId, "host_location_configured"));
        assertNull(text(hostId, "seeker_city"));
        assertNull(number(hostId, "seeker_radius_km"));
        assertFalse(bool(hostId, "seeker_location_configured"));

        // Legacy columns are preserved for a non-destructive deployment.
        assertEquals("Pune", text(seekerId, "location_city"));
        assertEquals(7, number(seekerId, "radius_km").intValue());
        assertEquals("Mumbai", text(hostId, "location_city"));
    }

    @Test
    void preferencesModeWinsAndUserMirrorIsFallbackWhenPreferencesAreMissing() throws Exception {
        UUID overriddenId = UUID.randomUUID();
        insertLegacyUser(overriddenId, "NEED_ROOM", "Delhi NCR", 28.6139, 77.2090, 5, true);
        insertPreference(overriddenId, "HAVE_ROOM");

        UUID fallbackId = UUID.randomUUID();
        insertLegacyUser(fallbackId, "NEED_ROOM", "Chennai", 13.0827, 80.2707, 2, true);

        runMigration();

        assertEquals("Delhi NCR", text(overriddenId, "host_city"));
        assertNull(text(overriddenId, "seeker_city"));
        assertNull(number(overriddenId, "seeker_radius_km"));

        assertEquals("Chennai", text(fallbackId, "seeker_city"));
        assertEquals(2, number(fallbackId, "seeker_radius_km").intValue());
        assertNull(text(fallbackId, "host_city"));
    }

    @Test
    void missingModeLeavesNewRoleStorageEmptyWithoutDeletingLegacyData() throws Exception {
        UUID unknownId = UUID.randomUUID();
        insertLegacyUser(unknownId, null, "Kolkata", 22.5726, 88.3639, 10, true);

        runMigration();

        assertNull(text(unknownId, "seeker_city"));
        assertNull(text(unknownId, "host_city"));
        assertFalse(bool(unknownId, "seeker_location_configured"));
        assertFalse(bool(unknownId, "host_location_configured"));
        assertEquals("Kolkata", text(unknownId, "location_city"));
        assertEquals(10, number(unknownId, "radius_km").intValue());
    }

    private void insertLegacyUser(UUID id, String lookingFor, String city,
                                  double lat, double lng, int radiusKm, boolean configured) {
        jdbc.update("""
                        INSERT INTO users
                            (id, looking_for, location_city, latitude, longitude, radius_km, location_configured)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                id, lookingFor, city, lat, lng, radiusKm, configured);
    }

    private void insertPreference(UUID userId, String lookingFor) {
        jdbc.update("INSERT INTO preferences (user_id, looking_for) VALUES (?, ?)", userId, lookingFor);
    }

    private void runMigration() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            ScriptUtils.executeSqlScript(
                    connection,
                    new ClassPathResource("db/migration/V6__separate_seeker_and_host_locations.sql"));
        }
    }

    private String text(UUID id, String column) {
        return jdbc.queryForObject("SELECT " + column + " FROM users WHERE id = ?", String.class, id);
    }

    private Double number(UUID id, String column) {
        return jdbc.queryForObject("SELECT " + column + " FROM users WHERE id = ?", Double.class, id);
    }

    private Boolean bool(UUID id, String column) {
        return jdbc.queryForObject("SELECT " + column + " FROM users WHERE id = ?", Boolean.class, id);
    }
}
