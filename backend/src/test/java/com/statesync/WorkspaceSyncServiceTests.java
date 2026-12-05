package com.statesync;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.statesync.dto.StateSyncDtos.*;
import com.statesync.service.PermissionService;
import com.statesync.service.WorkspaceSyncService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class WorkspaceSyncServiceTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private WorkspaceSyncService syncService;

    @Autowired
    private PermissionService permissionService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void casesEndpointReturnsSeededInvestigations() throws Exception {
        mockMvc.perform(get("/api/cases"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].caseCode").value("FRD-4821"))
                .andExpect(jsonPath("$[0].transactionAmountInr").value(1840000));
    }

    @Test
    void concurrentAnalystUpdateTriggersConflictAndResolvesCleanly() {
        WorkspaceStateDto initial = syncService.getOrCreateWorkspace("fraud-case-4821");
        long baseRev = initial.serverRevision();

        // Device B updates assignedAnalyst online
        SyncResponse devBRes = syncService.sync("fraud-case-4821", new SyncRequest(
                "device-B",
                "Analyst 31",
                baseRev,
                List.of(new SyncOperation("op-b1", "UPDATE_FIELD", "assignedAnalyst", "Analyst 31", "Analyst 17", null, null))
        ));
        assertEquals("Analyst 31", devBRes.state().assignedAnalyst());
        assertEquals("APPLIED", devBRes.outcomes().get(0).outcome());

        // Device A was offline at baseRev and proposes Analyst 22 + a Yjs delta
        SyncResponse devARes = syncService.sync("fraud-case-4821", new SyncRequest(
                "device-A",
                "Aarav Mehta",
                baseRev,
                List.of(
                        new SyncOperation("op-a1", "UPDATE_FIELD", "assignedAnalyst", "Analyst 22", "Analyst 17", null, null),
                        new SyncOperation("op-a2", "YJS_UPDATE", null, null, null, "AQIDBA==", null)
                )
        ));
        assertEquals("CONFLICT", devARes.outcomes().get(0).outcome());
        assertEquals("APPLIED", devARes.outcomes().get(1).outcome());
        // Server value must NOT be overwritten automatically
        assertEquals("Analyst 31", devARes.state().assignedAnalyst());
        assertEquals(1, devARes.state().conflicts().size());
        assertEquals("PENDING_REVIEW", devARes.state().conflicts().get(0).status());

        // Reconstruction on Device A reflects restored state and conflict
        ReconstructionResponse recon = syncService.reconstruct("fraud-case-4821",
                new ReconstructRequest("device-A", "Aarav Mehta", baseRev, 2, true, null));
        assertTrue(recon.showBriefing());
        assertTrue(recon.state().yjsUpdatesBase64().contains("AQIDBA=="));

        // Resolve conflict via backend validation
        String conflictId = devARes.state().conflicts().get(0).id();
        WorkspaceStateDto resolved = syncService.resolveConflict("fraud-case-4821", conflictId,
                new ResolveConflictRequest("device-A", "Aarav Mehta", "SELECT_ALTERNATIVE", "Analyst 22", devARes.serverRevision()));
        assertEquals("Analyst 22", resolved.assignedAnalyst());
        assertEquals("RESOLVED", resolved.conflicts().get(0).status());
    }

    @Test
    void revokedPermissionBlocksApprovalAndQuarantinesCommand() throws Exception {
        permissionService.revokeApproval("Aarav Mehta", "Governance review hold");

        EscalationActionRequest req = new EscalationActionRequest(
                "device-A",
                "Aarav Mehta",
                new EscalationDraft(
                        "Coordinated Mule Layering",
                        "P1 - Critical Immediate Freeze",
                        "Summary preserved",
                        "Freeze account",
                        "FIU-4821",
                        "Senior Fraud Approver (L3)",
                        "SUBMITTED",
                        100,
                        List.of("EV-101")
                )
        );

        mockMvc.perform(post("/api/workspaces/fraud-case-4821/escalation/approve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.accepted").value(false))
                .andExpect(jsonPath("$.status").value("QUARANTINED"))
                .andExpect(jsonPath("$.quarantinedCommandId").value("CMD-4821-APPROVE"));

        permissionService.restoreApproval("Aarav Mehta");
        mockMvc.perform(post("/api/workspaces/fraud-case-4821/escalation/approve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accepted").value(true))
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    @Test
    void duplicateOperationIdIsIgnoredIdempotently() {
        WorkspaceStateDto initial = syncService.getOrCreateWorkspace("fraud-case-4821");
        long baseRev = initial.serverRevision();

        SyncOperation op = new SyncOperation("op-idem-1", "SET_WORKFLOW_STAGE", null, "DEEP_DIVE", null, null, null);
        SyncResponse first = syncService.sync("fraud-case-4821", new SyncRequest("device-A", "Aarav Mehta", baseRev, List.of(op)));
        assertEquals("APPLIED", first.outcomes().get(0).outcome());
        assertEquals(baseRev + 1, first.serverRevision());

        SyncResponse retry = syncService.sync("fraud-case-4821", new SyncRequest("device-A", "Aarav Mehta", baseRev, List.of(op)));
        assertEquals("IGNORED", retry.outcomes().get(0).outcome());
        assertEquals(first.serverRevision(), retry.serverRevision());
    }
}
