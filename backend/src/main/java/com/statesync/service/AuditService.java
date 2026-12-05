package com.statesync.service;

import com.statesync.dto.StateSyncDtos.AuditEventDto;
import com.statesync.entity.AuditEventEntity;
import com.statesync.repo.AuditEventRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class AuditService {

    private final AuditEventRepository repository;
    private final AtomicLong seq = new AtomicLong(100);

    public AuditService(AuditEventRepository repository) {
        this.repository = repository;
    }

    public AuditEventDto record(String caseId, String eventType, String description,
                                String deviceId, String actor, long revision, String status) {
        String id = "evt-" + UUID.randomUUID().toString().substring(0, 8);
        String ts = Instant.now().toString();
        long order = seq.incrementAndGet();
        AuditEventEntity entity = new AuditEventEntity(
                id,
                caseId,
                ts,
                eventType,
                description,
                deviceId == null || deviceId.isBlank() ? "server" : deviceId,
                actor == null || actor.isBlank() ? "System" : actor,
                revision,
                status,
                order
        );
        repository.save(entity);
        return toDto(entity);
    }

    public List<AuditEventDto> getAllEvents() {
        return repository.findAllByOrderBySequenceOrderDesc().stream().map(this::toDto).toList();
    }

    public List<AuditEventDto> getEventsForCase(String caseId) {
        return repository.findByCaseIdOrderBySequenceOrderDesc(caseId).stream().map(this::toDto).toList();
    }

    private AuditEventDto toDto(AuditEventEntity e) {
        return new AuditEventDto(
                e.getId(),
                e.getCaseId(),
                e.getTimestamp(),
                e.getEventType(),
                e.getDescription(),
                e.getDeviceId(),
                e.getActor(),
                e.getRevision(),
                e.getStatus()
        );
    }
}
