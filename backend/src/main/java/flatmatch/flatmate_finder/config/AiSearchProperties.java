package flatmatch.flatmate_finder.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.ai.search")
@Getter
@Setter
public class AiSearchProperties {

    private boolean enabled = true;
    private String provider = "openai-compatible";
    private String baseUrl = "https://api.openai.com/v1";
    private String apiKey = "";
    private String model = "gpt-4o-mini";
    private int connectTimeoutMs = 3000;
    private int readTimeoutMs = 8000;
    private int maxQueryLength = 300;
    private int rateLimitPerMinute = 15;

    public boolean isConfigured() {
        return enabled && apiKey != null && !apiKey.isBlank()
                && baseUrl != null && !baseUrl.isBlank()
                && model != null && !model.isBlank();
    }
}
