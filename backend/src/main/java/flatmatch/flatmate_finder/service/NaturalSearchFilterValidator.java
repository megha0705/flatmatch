package flatmatch.flatmate_finder.service;

import flatmatch.flatmate_finder.dto.ExtractedSearchFilters;
import flatmatch.flatmate_finder.dto.ExtractedSearchFilters.SearchType;
import flatmatch.flatmate_finder.entity.enums.Diet;
import flatmatch.flatmate_finder.entity.enums.Furnishing;
import flatmatch.flatmate_finder.entity.enums.Gender;
import flatmatch.flatmate_finder.entity.enums.GuestPolicy;
import flatmatch.flatmate_finder.entity.enums.ListingGender;
import flatmatch.flatmate_finder.entity.enums.Occupation;
import flatmatch.flatmate_finder.entity.enums.RoomType;
import flatmatch.flatmate_finder.entity.enums.SleepSchedule;
import flatmatch.flatmate_finder.entity.enums.SubstanceUse;
import flatmatch.flatmate_finder.entity.enums.WorkMode;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Strictly parses and validates structured JSON returned by the LLM.
 * Rejects unexpected keys, invalid enums, out-of-range numbers, past dates,
 * control characters, and suspicious SQL/markup characters.
 */
@Component
public class NaturalSearchFilterValidator {

    private static final int MIN_RENT = 1;
    private static final int MAX_RENT = 1_000_000;
    private static final int MAX_CITY_LENGTH = 80;
    private static final int MAX_LOCALITY_LENGTH = 120;
    private static final int MAX_UNSUPPORTED_ITEMS = 8;
    private static final int MAX_UNSUPPORTED_ITEM_LENGTH = 80;

    private static final Pattern SAFE_LOCATION_PATTERN =
            Pattern.compile("^[\\p{L}\\p{N}\\s,.'()/-]+$");
    private static final Pattern SUSPICIOUS_SQL_PATTERN =
            Pattern.compile("(?i)(--|;|/\\*|\\*/|\\bdrop\\s+table\\b|\\bdelete\\s+from\\b|\\bunion\\s+select\\b|\\binsert\\s+into\\b|\\bupdate\\s+\\w+\\s+set\\b|<script)");

    private static final Set<String> ALLOWED_KEYS = Set.of(
            "searchType",
            "city",
            "locality",
            "minRent",
            "maxRent",
            "roomType",
            "furnishing",
            "genderAllowed",
            "availableBy",
            "diet",
            "smoking",
            "drinking",
            "sleepSchedule",
            "minCleanliness",
            "maxNoiseLevel",
            "guests",
            "workMode",
            "occupation",
            "hostGender",
            "ambiguous",
            "unsupportedPreferences"
    );

    private final ObjectMapper objectMapper;
    private final ZoneId todayZone;

    public NaturalSearchFilterValidator() {
        this(new ObjectMapper(), ZoneId.of("Asia/Kolkata"));
    }

    NaturalSearchFilterValidator(ObjectMapper objectMapper, ZoneId todayZone) {
        this.objectMapper = objectMapper;
        this.todayZone = todayZone;
    }

    /**
     * Sanitizes and validates raw user query input before calling the LLM.
     */
    public String sanitizeUserQuery(String rawQuery, int maxLength) {
        if (rawQuery == null) {
            throw new InvalidQueryException("Please describe what you are looking for.");
        }
        if (rawQuery.chars().anyMatch(Character::isISOControl)) {
            throw new InvalidQueryException("Search query contains unsupported control characters.");
        }
        String normalized = rawQuery.trim().replaceAll("\\s+", " ");
        if (normalized.isBlank()) {
            throw new InvalidQueryException("Please describe what you are looking for.");
        }
        if (normalized.length() < 3) {
            throw new InvalidQueryException("Please type at least 3 characters describing what you need.");
        }
        if (normalized.length() > maxLength) {
            throw new InvalidQueryException("Search query must be " + maxLength + " characters or fewer.");
        }
        if (SUSPICIOUS_SQL_PATTERN.matcher(normalized).find()) {
            throw new InvalidQueryException("That query contains unsupported characters or commands. Please describe your room or flatmate in plain language.");
        }
        return normalized;
    }

    /**
     * Parses raw LLM JSON text into validated {@link ExtractedSearchFilters}.
     */
    public ExtractedSearchFilters parseAndValidate(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new FilterValidationException("The AI assistant returned an empty response.");
        }
        String cleaned = stripOuterCodeFence(rawJson.trim());

        JsonNode root;
        try {
            root = objectMapper.readTree(cleaned);
        } catch (JacksonException ex) {
            throw new FilterValidationException("The AI assistant returned invalid JSON.");
        }

        if (root == null || !root.isObject()) {
            throw new FilterValidationException("Expected a JSON object from the AI assistant.");
        }

        for (Map.Entry<String, JsonNode> entry : root.properties()) {
            if (!ALLOWED_KEYS.contains(entry.getKey())) {
                throw new FilterValidationException(
                        "Unsupported filter field returned by AI: " + entry.getKey());
            }
        }

        SearchType searchType = parseEnum(root, "searchType", SearchType.class);
        String city = parseLocation(root, "city", MAX_CITY_LENGTH);
        String locality = parseLocation(root, "locality", MAX_LOCALITY_LENGTH);

        Integer minRent = parseIntInRange(root, "minRent", MIN_RENT, MAX_RENT);
        Integer maxRent = parseIntInRange(root, "maxRent", MIN_RENT, MAX_RENT);
        if (minRent != null && maxRent != null && minRent > maxRent) {
            throw new FilterValidationException("Minimum budget cannot exceed maximum budget.");
        }

        RoomType roomType = parseEnum(root, "roomType", RoomType.class);
        Furnishing furnishing = parseEnum(root, "furnishing", Furnishing.class);
        ListingGender genderAllowed = parseEnum(root, "genderAllowed", ListingGender.class);
        LocalDate availableBy = parseFutureOrTodayDate(root, "availableBy");

        Diet diet = parseEnum(root, "diet", Diet.class);
        SubstanceUse smoking = parseEnum(root, "smoking", SubstanceUse.class);
        SubstanceUse drinking = parseEnum(root, "drinking", SubstanceUse.class);
        SleepSchedule sleepSchedule = parseEnum(root, "sleepSchedule", SleepSchedule.class);
        Integer minCleanliness = parseIntInRange(root, "minCleanliness", 1, 5);
        Integer maxNoiseLevel = parseIntInRange(root, "maxNoiseLevel", 1, 5);
        GuestPolicy guests = parseEnum(root, "guests", GuestPolicy.class);
        WorkMode workMode = parseEnum(root, "workMode", WorkMode.class);
        Occupation occupation = parseEnum(root, "occupation", Occupation.class);
        Gender hostGender = parseEnum(root, "hostGender", Gender.class);

        boolean ambiguous = parseBoolean(root, "ambiguous");
        List<String> unsupported = parseStringList(root, "unsupportedPreferences");

        return ExtractedSearchFilters.builder()
                .searchType(searchType != null ? searchType : SearchType.BOTH)
                .city(city)
                .locality(locality)
                .minRent(minRent)
                .maxRent(maxRent)
                .roomType(roomType)
                .furnishing(furnishing)
                .genderAllowed(genderAllowed)
                .availableBy(availableBy)
                .diet(diet)
                .smoking(smoking)
                .drinking(drinking)
                .sleepSchedule(sleepSchedule)
                .minCleanliness(minCleanliness != null ? minCleanliness.shortValue() : null)
                .maxNoiseLevel(maxNoiseLevel != null ? maxNoiseLevel.shortValue() : null)
                .guests(guests)
                .workMode(workMode)
                .occupation(occupation)
                .hostGender(hostGender)
                .ambiguous(ambiguous)
                .unsupportedPreferences(unsupported)
                .build();
    }

    private String parseLocation(JsonNode root, String field, int maxLength) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            throw new FilterValidationException(field + " must be a string.");
        }
        String value = node.asString().trim().replaceAll("\\s+", " ");
        if (value.isEmpty()) {
            return null;
        }
        if (value.length() > maxLength) {
            throw new FilterValidationException(field + " exceeds maximum length.");
        }
        if (value.chars().anyMatch(Character::isISOControl)
                || SUSPICIOUS_SQL_PATTERN.matcher(value).find()
                || !SAFE_LOCATION_PATTERN.matcher(value).matches()) {
            throw new FilterValidationException(field + " contains invalid characters.");
        }
        return value;
    }

    private Integer parseIntInRange(JsonNode root, String field, int min, int max) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isIntegralNumber() || !node.canConvertToInt()) {
            throw new FilterValidationException(field + " must be a whole number.");
        }
        int value = node.intValue();
        if (value < min || value > max) {
            throw new FilterValidationException(
                    field + " must be between " + min + " and " + max + ".");
        }
        return value;
    }

    private <E extends Enum<E>> E parseEnum(JsonNode root, String field, Class<E> enumType) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            throw new FilterValidationException(field + " must be a string.");
        }
        String raw = node.asString().trim();
        if (raw.isEmpty()) {
            return null;
        }
        try {
            return Enum.valueOf(enumType, raw.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new FilterValidationException(
                    "Invalid value '" + raw + "' for " + field + ".");
        }
    }

    private LocalDate parseFutureOrTodayDate(JsonNode root, String field) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            throw new FilterValidationException(field + " must be an ISO date string.");
        }
        String raw = node.asString().trim();
        if (raw.isEmpty()) {
            return null;
        }
        LocalDate parsed;
        try {
            parsed = LocalDate.parse(raw);
        } catch (DateTimeParseException ex) {
            throw new FilterValidationException(field + " must use YYYY-MM-DD format.");
        }
        if (parsed.isBefore(LocalDate.now(todayZone))) {
            throw new FilterValidationException(field + " cannot be in the past.");
        }
        return parsed;
    }

    private boolean parseBoolean(JsonNode root, String field) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return false;
        }
        if (!node.isBoolean()) {
            throw new FilterValidationException(field + " must be a boolean.");
        }
        return node.booleanValue();
    }

    private List<String> parseStringList(JsonNode root, String field) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull()) {
            return List.of();
        }
        if (!node.isArray()) {
            throw new FilterValidationException(field + " must be an array of strings.");
        }
        List<String> items = new ArrayList<>();
        for (JsonNode child : node) {
            if (child == null || child.isNull()) {
                continue;
            }
            if (!child.isString()) {
                throw new FilterValidationException(field + " items must be strings.");
            }
            String text = child.asString().trim().replaceAll("\\s+", " ");
            if (text.isEmpty() || text.chars().anyMatch(Character::isISOControl)) {
                continue;
            }
            if (text.length() > MAX_UNSUPPORTED_ITEM_LENGTH) {
                text = text.substring(0, MAX_UNSUPPORTED_ITEM_LENGTH);
            }
            items.add(text);
            if (items.size() >= MAX_UNSUPPORTED_ITEMS) {
                break;
            }
        }
        return List.copyOf(items);
    }

    private static String stripOuterCodeFence(String text) {
        if (text.startsWith("```") && text.endsWith("```")) {
            int firstNewline = text.indexOf('\n');
            if (firstNewline > 0 && firstNewline < text.length() - 3) {
                return text.substring(firstNewline + 1, text.length() - 3).trim();
            }
        }
        return text;
    }

    public static class InvalidQueryException extends RuntimeException {
        public InvalidQueryException(String message) {
            super(message);
        }
    }

    public static class FilterValidationException extends RuntimeException {
        public FilterValidationException(String message) {
            super(message);
        }
    }
}
