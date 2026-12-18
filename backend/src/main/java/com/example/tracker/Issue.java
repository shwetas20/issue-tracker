package com.example.tracker;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
public class Issue {
  public enum Status { OPEN, IN_PROGRESS, CLOSED }
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
  public String title;
  @Column(length = 4000) public String description;
  @Enumerated(EnumType.STRING) public Status status = Status.OPEN;
  public String createdBy;
  public String assignee;
  public Instant createdAt = Instant.now();
  @Version public Long version;
}
