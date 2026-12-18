package flatmatch.flatmate_finder.entity;

import flatmatch.flatmate_finder.entity.enums.*;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.Instant;
import java.util.UUID;

import static jakarta.persistence.EnumType.STRING;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "email", nullable = false)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(STRING)
    @Column(name = "role", nullable = false)
    @Builder.Default
    private Role role = Role.USER;

    @Enumerated(STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified = false;

    @Enumerated(STRING)
    @Column(name = "looking_for")
    private LookingFor lookingFor;

    // Legacy shared location columns, kept for migration compatibility.
    @Column(name = "location_city")
    private String locationCity;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "radius_km")
    private Integer radiusKm;

    @Column(name = "location_configured", nullable = false)
    @Builder.Default
    private boolean locationConfigured = false;

    @Column(name = "seeker_city")
    private String seekerCity;

    @Column(name = "seeker_latitude")
    private Double seekerLatitude;

    @Column(name = "seeker_longitude")
    private Double seekerLongitude;

    @Column(name = "seeker_radius_km")
    private Integer seekerRadiusKm;

    @Column(name = "seeker_location_configured", nullable = false)
    @Builder.Default
    private boolean seekerLocationConfigured = false;

    @Column(name = "host_city")
    private String hostCity;

    @Column(name = "host_latitude")
    private Double hostLatitude;

    @Column(name = "host_longitude")
    private Double hostLongitude;

    @Column(name = "host_location_configured", nullable = false)
    @Builder.Default
    private boolean hostLocationConfigured = false;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "last_active_at")
    private Instant lastActiveAt;
}
