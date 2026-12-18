package com.example.tracker;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface CommentRepo extends JpaRepository<Comment, Long> { List<Comment> findByIssueIdOrderByCreatedAt(Long issueId); }
