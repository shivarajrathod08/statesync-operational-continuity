package com.statesync.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "audit_events")
public class AuditEventEntity {

    @Id
    private String id;
    private String caseId;
    private String timestamp;
    private String eventType;

    @Column(length = 1024)
    private String description;
    private String deviceId;
    private String actor;
    private long revision;
    private String status;
    private long sequenceOrder;

    public AuditEventEntity() {}

    public AuditEventEntity(String id, String caseId, String timestamp, String eventType,
                            String description, String deviceId, String actor,
                            long revision, String status, long sequenceOrder) {
        this.id = id;
        this.caseId = caseId;
        this.timestamp = timestamp;
        this.eventType = eventType;
        this.description = description;
        this.deviceId = deviceId;
        this.actor = actor;
        this.revision = revision;
        this.status = status;
        this.sequenceOrder = sequenceOrder;
    }

    public String getId() { return id; }
    public String getCaseId() { return caseId; }
    public String getTimestamp() { return timestamp; }
    public String getEventType() { return eventType; }
    public String getDescription() { return description; }
    public String getDeviceId() { return deviceId; }
    public String getActor() { return actor; }
    public long getRevision() { return revision; }
    public String getStatus() { return status; }
    public long getSequenceOrder() { return sequenceOrder; }
}
