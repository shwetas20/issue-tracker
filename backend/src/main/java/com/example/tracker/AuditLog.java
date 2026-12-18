package com.example.tracker;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
public class AuditLog {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  public Long issueId;
  public String author;
  @Column(length = 2000) public String text;
  public Instant createdAt = Instant.now();
}
