package com.statesync.service;

import com.statesync.dto.StateSyncDtos.PermissionStatusDto;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PermissionService {

    private final Map<String, PermissionStatusDto> permissions = new ConcurrentHashMap<>();

    public PermissionStatusDto getPermissions(String actor) {
        String key = normalizeActor(actor);
        return permissions.computeIfAbsent(key, k -> new PermissionStatusDto(
                k,
                "ROLE_SENIOR_APPROVER_L3",
                true,
                true,
                true,
                "ACTIVE",
                null,
                Instant.now().toString()
        ));
    }

    public PermissionStatusDto revokeApproval(String actor, String reason) {
        String key = normalizeActor(actor);
        PermissionStatusDto current = getPermissions(key);
        PermissionStatusDto updated = new PermissionStatusDto(
                current.actor(),
                "ROLE_ANALYST_L2_RESTRICTED",
                true,
                true,
                false,
                "REVOKED",
                reason != null && !reason.isBlank()
                        ? reason
                        : "Approval authority revoked by Risk Governance Policy (Dual-Control Review).",
                Instant.now().toString()
        );
        permissions.put(key, updated);
        return updated;
    }

    public PermissionStatusDto restoreApproval(String actor) {
        String key = normalizeActor(actor);
        PermissionStatusDto updated = new PermissionStatusDto(
                key,
                "ROLE_SENIOR_APPROVER_L3",
                true,
                true,
                true,
                "ACTIVE",
                null,
                Instant.now().toString()
        );
        permissions.put(key, updated);
        return updated;
    }

    private String normalizeActor(String actor) {
        return (actor == null || actor.isBlank()) ? "Aarav Mehta" : actor.trim();
    }
}
