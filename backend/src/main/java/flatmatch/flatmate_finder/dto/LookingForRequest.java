package flatmatch.flatmate_finder.dto;

import flatmatch.flatmate_finder.entity.enums.LookingFor;
import jakarta.validation.constraints.NotNull;

public record LookingForRequest(@NotNull LookingFor lookingFor) {
}
