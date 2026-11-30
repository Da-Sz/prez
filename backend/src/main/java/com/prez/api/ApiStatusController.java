package com.prez.api;

import java.time.Clock;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Minimal endpoint proving the DTO-only boundary; real features arrive in later tickets. */
@RestController
public class ApiStatusController {

  private final Clock clock;

  public ApiStatusController(Clock clock) {
    this.clock = clock;
  }

  @GetMapping("/api/status")
  public ApiStatus status() {
    return new ApiStatus("UP", clock.instant());
  }
}
