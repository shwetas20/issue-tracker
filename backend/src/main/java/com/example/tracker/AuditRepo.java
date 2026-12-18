package com.example.tracker;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface AuditRepo extends JpaRepository<AuditLog, Long> { List<AuditLog> findByIssueIdOrderByCreatedAt(Long issueId); }
