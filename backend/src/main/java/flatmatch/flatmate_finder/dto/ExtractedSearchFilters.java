package flatmatch.flatmate_finder.dto;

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
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

/**
 * Validated, structured search filters extracted from a natural-language query.
 * Every field maps directly to an actual entity column and enum in the backend.
 */
@Getter
@Builder
public class ExtractedSearchFilters {

    public enum SearchType { ROOM, FLATMATE, BOTH }

    private final SearchType searchType;
    private final String city;
    private final String locality;
    private final Integer minRent;
    private final Integer maxRent;
    private final RoomType roomType;
    private final Furnishing furnishing;
    private final ListingGender genderAllowed;
    private final LocalDate availableBy;

    // Host / flatmate preferences & profile attributes
    private final Diet diet;
    private final SubstanceUse smoking;
    private final SubstanceUse drinking;
    private final SleepSchedule sleepSchedule;
    private final Short minCleanliness;
    private final Short maxNoiseLevel;
    private final GuestPolicy guests;
    private final WorkMode workMode;
    private final Occupation occupation;
    private final Gender hostGender;

    private final boolean ambiguous;
    private final List<String> unsupportedPreferences;

    public boolean hasAnySearchFilter() {
        return city != null
                || locality != null
                || minRent != null
                || maxRent != null
                || roomType != null
                || furnishing != null
                || genderAllowed != null
                || availableBy != null
                || diet != null
                || smoking != null
                || drinking != null
                || sleepSchedule != null
                || minCleanliness != null
                || maxNoiseLevel != null
                || guests != null
                || workMode != null
                || occupation != null
                || hostGender != null;
    }

    public ListingSearchCriteria toListingCriteria() {
        ListingSearchCriteria criteria = new ListingSearchCriteria();
        criteria.setCity(city);
        criteria.setLocality(locality);
        criteria.setMinRent(minRent);
        criteria.setMaxRent(maxRent);
        criteria.setRoomType(roomType);
        criteria.setFurnishing(furnishing);
        criteria.setGenderAllowed(genderAllowed);
        criteria.setAvailableBy(availableBy);
        criteria.setDiet(diet);
        criteria.setSmoking(smoking);
        criteria.setDrinking(drinking);
        criteria.setSleepSchedule(sleepSchedule);
        criteria.setMinCleanliness(minCleanliness);
        criteria.setMaxNoiseLevel(maxNoiseLevel);
        criteria.setGuests(guests);
        criteria.setWorkMode(workMode);
        criteria.setOccupation(occupation);
        criteria.setHostGender(hostGender);
        // Natural-language queries should not silently stay locked to an old saved pin
        criteria.setUseMyLocation(false);
        return criteria;
    }
}
