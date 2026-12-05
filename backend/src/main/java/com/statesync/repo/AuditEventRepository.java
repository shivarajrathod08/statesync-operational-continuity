package com.statesync.repo;

import com.statesync.entity.AuditEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditEventRepository extends JpaRepository<AuditEventEntity, String> {
    List<AuditEventEntity> findByCaseIdOrderBySequenceOrderDesc(String caseId);
    List<AuditEventEntity> findAllByOrderBySequenceOrderDesc();
}
