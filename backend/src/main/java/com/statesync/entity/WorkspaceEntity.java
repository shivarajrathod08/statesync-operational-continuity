package com.statesync.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;

@Entity
@Table(name = "workspaces")
public class WorkspaceEntity {

    @Id
    private String caseId;

    private long serverRevision;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String stateJson;

    @Lob
    @Column(columnDefinition = "CLOB")
    private String fieldRevisionsJson;

    public WorkspaceEntity() {}

    public WorkspaceEntity(String caseId, long serverRevision, String stateJson, String fieldRevisionsJson) {
        this.caseId = caseId;
        this.serverRevision = serverRevision;
        this.stateJson = stateJson;
        this.fieldRevisionsJson = fieldRevisionsJson;
    }

    public String getCaseId() { return caseId; }
    public void setCaseId(String caseId) { this.caseId = caseId; }
    public long getServerRevision() { return serverRevision; }
    public void setServerRevision(long serverRevision) { this.serverRevision = serverRevision; }
    public String getStateJson() { return stateJson; }
    public void setStateJson(String stateJson) { this.stateJson = stateJson; }
    public String getFieldRevisionsJson() { return fieldRevisionsJson; }
    public void setFieldRevisionsJson(String fieldRevisionsJson) { this.fieldRevisionsJson = fieldRevisionsJson; }
}
