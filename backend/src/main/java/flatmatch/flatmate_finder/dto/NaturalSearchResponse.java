package flatmatch.flatmate_finder.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class NaturalSearchResponse {

    private final String query;
    private final String searchType;
    private final ExtractedSearchFilters extractedFilters;
    private final PageResponse<ListingResponse> results;
    private final boolean broadQuery;
    private final boolean ambiguous;
    private final boolean fallbackToManual;
    private final List<String> ignoredPreferences;
    private final String message;
}
