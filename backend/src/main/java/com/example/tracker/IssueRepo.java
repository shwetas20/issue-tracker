package com.example.tracker;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface IssueRepo extends JpaRepository<Issue, Long> { List<Issue> findByTitleContainingIgnoreCaseOrderByCreatedAtDesc(String q); }
