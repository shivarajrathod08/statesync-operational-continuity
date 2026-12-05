package com.statesync.controller;

import com.statesync.dto.StateSyncDtos.*;
import com.statesync.service.WorkspaceSyncService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

    private final WorkspaceSyncService syncService;

    public WorkspaceController(WorkspaceSyncService syncService) {
        this.syncService = syncService;
    }

    @GetMapping("/{caseId}")
    public WorkspaceStateDto getWorkspace(@PathVariable String caseId) {
        return syncService.getOrCreateWorkspace(caseId);
    }

    @PostMapping("/{caseId}/sync")
    public SyncResponse syncWorkspace(@PathVariable String caseId, @RequestBody SyncRequest request) {
        return syncService.sync(caseId, request);
    }

    @PostMapping("/{caseId}/reconstruct")
    public ReconstructionResponse reconstructWorkspace(@PathVariable String caseId,
                                                       @RequestBody ReconstructRequest request) {
        return syncService.reconstruct(caseId, request);
    }

    @PostMapping("/{caseId}/conflicts/{conflictId}/resolve")
    public ResponseEntity<?> resolveConflict(@PathVariable String caseId,
                                             @PathVariable String conflictId,
                                             @RequestBody ResolveConflictRequest request) {
        try {
            return ResponseEntity.ok(syncService.resolveConflict(caseId, conflictId, request));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", ex.getMessage()));
        }
    }

    @PostMapping("/{caseId}/escalation/submit")
    public EscalationActionResponse submitEscalation(@PathVariable String caseId,
                                                     @RequestBody EscalationActionRequest request) {
        return syncService.submitEscalation(caseId, request);
    }

    @PostMapping("/{caseId}/escalation/approve")
    public ResponseEntity<EscalationActionResponse> approveEscalation(@PathVariable String caseId,
                                                                      @RequestBody EscalationActionRequest request) {
        EscalationActionResponse res = syncService.approveEscalation(caseId, request);
        if (!res.accepted()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(res);
        }
        return ResponseEntity.ok(res);
    }
}
