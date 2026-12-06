package org.lunarfrontier;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record WorkspaceSnapshot(@NotNull @Valid Workspace data, @NotNull @PositiveOrZero Long version) {

    public record Workspace(
        @NotNull List<@NotNull @Valid Site> sites,
        @NotNull @Valid Settings settings,
        @NotNull List<@NotNull @Valid AnalysisRun> history,
        @NotNull List<@NotNull @Valid Activity> activity,
        @NotNull @Positive Long nextSite
    ) {}

    public record Site(
        @NotBlank @Size(max = 40) String id,
        @NotBlank @Size(max = 55) String name,
        @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal crater,
        @NotNull @DecimalMin("0") @DecimalMax("90") BigDecimal slope,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal sunlight,
        @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal obstacles
    ) {}

    public record Settings(@NotNull @Valid Weights weights, @NotBlank @Size(max = 36) String hazardName) {}

    public record Weights(
        @NotNull @Min(0) @Max(100) Integer crater,
        @NotNull @Min(0) @Max(100) Integer slope,
        @NotNull @Min(0) @Max(100) Integer sunlight,
        @NotNull @Min(0) @Max(100) Integer obstacles
    ) {
        @AssertTrue(message = "Scoring weights must add up to 100.")
        @JsonIgnore
        public boolean isTotalValid() {
            return crater != null && slope != null && sunlight != null && obstacles != null
                && crater + slope + sunlight + obstacles == 100;
        }
    }

    public record AnalysisRun(
        @NotBlank @Size(max = 40) String id,
        @NotBlank @Size(max = 80) String name,
        @NotNull Instant date,
        @NotBlank @Pattern(regexp = "Completed|Draft") String status,
        @NotNull List<@NotNull @Valid Site> sites,
        @NotNull @Valid Settings settings
    ) {}

    public record Activity(
        @NotBlank @Size(max = 40) String id,
        @NotBlank @Size(max = 120) String title,
        @NotBlank @Size(max = 180) String detail,
        @NotNull Instant date,
        @NotBlank @Pattern(regexp = "analysis|site|settings") String kind,
        @NotNull Boolean read
    ) {}
}
