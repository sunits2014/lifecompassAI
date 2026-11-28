package dev.lifecompass.platform_api.api;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import dev.lifecompass.platform_api.models.HealthResponseModel;

@RestController 
@RequestMapping ("/api")
public class HealthController {

    @GetMapping ("/health")
    public HealthResponseModel health() {
        return new HealthResponseModel("OK", "platform-api");
    }
}
