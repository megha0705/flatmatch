package flatmatch.flatmate_finder.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NaturalSearchRequest {

    @NotBlank(message = "Please describe what you are looking for.")
    @Size(max = 300, message = "Search query must be 300 characters or fewer.")
    private String query;

    @Min(0)
    private Integer page = 0;

    @Min(1)
    @Max(50)
    private Integer size = 9;

    private String sort = "newest";
    private String direction = "desc";

    /** When true, only extract & validate filters without executing a DB search. */
    private Boolean previewOnly = false;
}
