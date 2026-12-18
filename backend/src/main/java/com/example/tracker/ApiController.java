package com.example.tracker;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class ApiController {
  public record Register(@NotBlank @Size(max = 50) String username, @Size(min = 8, max = 72) String password) {}
  public record NewIssue(@NotBlank @Size(max = 200) String title, @Size(max = 4000) String description) {}
  public record Change(Issue.Status status, String assignee) {}
  public record NewComment(@NotBlank @Size(max = 2000) String text) {}

  private final IssueRepo issues;
  private final CommentRepo comments;
  private final AuditRepo audit;
  private final UserRepo users;
  private final PasswordEncoder encoder;

  public ApiController(IssueRepo i, CommentRepo c, AuditRepo a, UserRepo u, PasswordEncoder e) {
    issues = i; comments = c; audit = a; users = u; encoder = e;
  }

  @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
  void register(@Valid @RequestBody Register r) {
    if (users.findByUsername(r.username()).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT);
    var u = new AppUser();
    u.username = r.username(); u.password = encoder.encode(r.password()); u.role = "USER";
    users.save(u);
  }

  @GetMapping("/issues")
  List<Issue> list(@RequestParam(defaultValue = "") String q) {
    return issues.findByTitleContainingIgnoreCaseOrderByCreatedAtDesc(q);
  }

  @PostMapping("/issues") @ResponseStatus(HttpStatus.CREATED) @Transactional
  Issue create(@Valid @RequestBody NewIssue n, Authentication me) {
    var i = new Issue();
    i.title = n.title(); i.description = n.description(); i.createdBy = me.getName();
    issues.save(i);
    log(i.id, me, "Created issue");
    return i;
  }

  @PatchMapping("/issues/{id}") @Transactional
  Issue change(@PathVariable Long id, @RequestBody Change c, Authentication me) {
    var i = find(id);
    boolean allowed = me.getName().equals(i.createdBy) || me.getName().equals(i.assignee)
      || me.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    if (!allowed) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    if (c.status() != null) { i.status = c.status(); log(id, me, "Status set to " + c.status()); }
    if (c.assignee() != null) {
      if (users.findByUsername(c.assignee()).isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
      i.assignee = c.assignee(); log(id, me, "Assigned to " + c.assignee());
    }
    return i;
  }

  @GetMapping("/issues/{id}/comments")
  List<Comment> comments(@PathVariable Long id) { find(id); return comments.findByIssueIdOrderByCreatedAt(id); }

  @PostMapping("/issues/{id}/comments") @ResponseStatus(HttpStatus.CREATED) @Transactional
  Comment comment(@PathVariable Long id, @Valid @RequestBody NewComment n, Authentication me) {
    find(id);
    var c = new Comment();
    c.issueId = id; c.author = me.getName(); c.text = n.text();
    log(id, me, "Added a comment");
    return comments.save(c);
  }

  @GetMapping("/issues/{id}/history")
  List<AuditLog> history(@PathVariable Long id) { find(id); return audit.findByIssueIdOrderByCreatedAt(id); }

  private Issue find(Long id) {
    return issues.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private void log(Long issueId, Authentication me, String text) {
    var a = new AuditLog();
    a.issueId = issueId; a.author = me.getName(); a.text = text;
    audit.save(a);
  }
}
