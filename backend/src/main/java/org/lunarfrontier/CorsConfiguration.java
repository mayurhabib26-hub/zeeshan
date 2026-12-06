package org.lunarfrontier;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfiguration implements WebMvcConfigurer {
    private final String allowedOrigin;

    public CorsConfiguration(@Value("${lunar.allowed-origin:}") String allowedOrigin) {
        this.allowedOrigin = allowedOrigin;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (!allowedOrigin.isBlank()) {
            registry.addMapping("/api/workspace").allowedOrigins(allowedOrigin).allowedMethods("GET", "PUT");
        }
    }
}
