package com.statesync.controller;

import com.statesync.dto.StateSyncDtos.AuditEventDto;
import com.statesync.service.AuditService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activity")
public class ActivityController {

    private final AuditService auditService;

    public ActivityController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping
    public List<AuditEventDto> listAll(@RequestParam(required = false) String caseId) {
        if (caseId != null && !caseId.isBlank()) {
            return auditService.getEventsForCase(caseId);
        }
        return auditService.getAllEvents();
    }

    @PostMapping
    public AuditEventDto recordClientEvent(@RequestBody AuditEventDto event) {
        return auditService.record(
                event.caseId() != null ? event.caseId() : "fraud-case-4821",
                event.eventType() != null ? event.eventType() : "CLIENT_EVENT",
                event.description() != null ? event.description() : "",
                event.deviceId(),
                event.actor(),
                event.revision(),
                event.status() != null ? event.status() : "Synced"
        );
    }
}
