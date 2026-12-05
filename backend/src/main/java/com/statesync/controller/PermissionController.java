package com.statesync.controller;

import com.statesync.dto.StateSyncDtos.PermissionStatusDto;
import com.statesync.service.AuditService;
import com.statesync.service.PermissionService;
import com.statesync.service.WorkspaceSyncService;
import com.statesync.ws.WorkspaceWebSocketHandler;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/permissions")
public class PermissionController {

    private final PermissionService permissionService;
    private final AuditService auditService;
    private final WorkspaceSyncService syncService;
    private final WorkspaceWebSocketHandler wsHandler;

    public PermissionController(PermissionService permissionService,
                                AuditService auditService,
                                WorkspaceSyncService syncService,
                                WorkspaceWebSocketHandler wsHandler) {
        this.permissionService = permissionService;
        this.auditService = auditService;
        this.syncService = syncService;
        this.wsHandler = wsHandler;
    }

    @GetMapping
    public PermissionStatusDto getPermissions(@RequestParam(defaultValue = "Aarav Mehta") String actor) {
        return permissionService.getPermissions(actor);
    }

    @PostMapping("/revoke")
    public PermissionStatusDto revoke(@RequestBody(required = false) Map<String, String> body) {
        String actor = body != null ? body.getOrDefault("actor", "Aarav Mehta") : "Aarav Mehta";
        String caseId = body != null ? body.getOrDefault("caseId", "fraud-case-4821") : "fraud-case-4821";
        String reason = body != null ? body.get("reason") : null;
        PermissionStatusDto updated = permissionService.revokeApproval(actor, reason);
        long rev = syncService.getOrCreateWorkspace(caseId).serverRevision();
        auditService.record(caseId, "PERMISSION_REVOKED",
                "Approval permission revoked for " + updated.actor() + " by Risk Governance Policy",
                "server", "Admin Security", rev, "Restricted");
        wsHandler.broadcastEvent(caseId, "PERMISSION_CHANGED", updated);
        return updated;
    }

    @PostMapping("/restore")
    public PermissionStatusDto restore(@RequestBody(required = false) Map<String, String> body) {
        String actor = body != null ? body.getOrDefault("actor", "Aarav Mehta") : "Aarav Mehta";
        String caseId = body != null ? body.getOrDefault("caseId", "fraud-case-4821") : "fraud-case-4821";
        PermissionStatusDto updated = permissionService.restoreApproval(actor);
        long rev = syncService.getOrCreateWorkspace(caseId).serverRevision();
        auditService.record(caseId, "PERMISSION_RESTORED",
                "Approval permission restored for " + updated.actor() + " (ROLE_SENIOR_APPROVER_L3)",
                "server", "Admin Security", rev, "Synced");
        wsHandler.broadcastEvent(caseId, "PERMISSION_CHANGED", updated);
        return updated;
    }
}
