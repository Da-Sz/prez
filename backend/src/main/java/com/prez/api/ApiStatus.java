package com.prez.api;

import java.time.Instant;

/** Response DTO for the status endpoint. Never a persistence entity. */
public record ApiStatus(String status, Instant checkedAt) {}
