import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface Issue {
  id: number;
  title: string;
  description?: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  createdBy: string;
  assignee?: string | null;
}

interface ActivityItem {
  id: number;
  author: string;
  text: string;
  createdAt?: string;
}

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
    <main class="page">
      <h1>Issue Tracker</h1>

      @if (error()) {
        <p class="message error" role="alert">{{ error() }}</p>
      }
      @if (success()) {
        <p class="message success">{{ success() }}</p>
      }

      @if (!loggedIn()) {
        <section class="card">
          <h2>Sign in or create an account</h2>
          <input [(ngModel)]="username" placeholder="Username">
          <input
            [(ngModel)]="password"
            type="password"
            placeholder="Password (8+ characters)">
          <button (click)="load()" [disabled]="loading()">Log in</button>
          <button (click)="register()" [disabled]="loading()">Create account</button>
        </section>
      } @else {
        <div class="toolbar">
          <input [(ngModel)]="search" placeholder="Search issue titles">
          <button (click)="load()" [disabled]="loading()">Search</button>
          <button (click)="clearSearch()" [disabled]="loading()">Clear</button>

          <select [(ngModel)]="statusFilter" aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="CLOSED">Closed</option>
          </select>

          <button class="secondary" (click)="logout()">Log out</button>
        </div>

        <section class="card">
          <h2>Create an issue</h2>
          <input [(ngModel)]="title" placeholder="Issue title">
          <textarea [(ngModel)]="description" placeholder="Description"></textarea>
          <button (click)="add()" [disabled]="loading() || !title.trim()">
            Add issue
          </button>
        </section>

        @if (loading()) {
          <p>Loading…</p>
        }

        <section class="card">
          <h2>Issues</h2>
          <ul class="issue-list">
            @for (issue of visibleIssues(); track issue.id) {
              <li>
                <div>
                  <button class="issue-title" (click)="openIssue(issue)">
                    #{{ issue.id }} {{ issue.title }}
                  </button>
                  <p>
                    <span class="badge">{{ issue.status }}</span>
                    · created by {{ issue.createdBy }}
                    @if (issue.assignee) {
                      · assigned to {{ issue.assignee }}
                    }
                  </p>
                </div>
                @if (issue.status !== 'CLOSED') {
                  <button class="secondary" (click)="changeStatus(issue, 'CLOSED')">
                    Close
                  </button>
                }
              </li>
            } @empty {
              <li>No matching issues.</li>
            }
          </ul>
        </section>

        @if (selectedIssue(); as issue) {
          <section class="card details">
            <button class="secondary" (click)="closeDetails()">Close details</button>
            <h2>#{{ issue.id }} {{ issue.title }}</h2>
            <p>{{ issue.description || 'No description provided.' }}</p>
            <p>Created by: {{ issue.createdBy }}</p>

            <label>
              Status
              <select
                [value]="issue.status"
                (change)="changeStatus(issue, $any($event.target).value)">
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="CLOSED">Closed</option>
              </select>
            </label>

            <div class="row">
              <input [(ngModel)]="assignee" placeholder="Assignee username">
              <button (click)="assign(issue)" [disabled]="loading() || !assignee.trim()">
                Assign
              </button>
            </div>

            <h3>Comments</h3>
            <ul>
              @for (comment of comments(); track comment.id) {
                <li><strong>{{ comment.author }}:</strong> {{ comment.text }}</li>
              } @empty {
                <li>No comments yet.</li>
              }
            </ul>

            <div class="row">
              <input [(ngModel)]="commentText" placeholder="Write a comment">
              <button
                (click)="addComment(issue)"
                [disabled]="loading() || !commentText.trim()">
                Add comment
              </button>
            </div>

            <h3>Activity history</h3>
            <ul>
              @for (entry of history(); track entry.id) {
                <li>{{ entry.author }}: {{ entry.text }}</li>
              } @empty {
                <li>No history yet.</li>
              }
            </ul>
          </section>
        }
      }
    </main>
  `,
  styles: [`
    .page { max-width: 850px; margin: 32px auto; padding: 0 16px; font-family: Arial, sans-serif; }
    .card { border: 1px solid #ddd; border-radius: 10px; padding: 18px; margin: 16px 0; }
    input, textarea, select { padding: 10px; margin: 5px; }
    textarea { display: block; width: min(95%, 600px); min-height: 70px; }
    button { padding: 9px 13px; margin: 5px; cursor: pointer; }
    button:disabled { opacity: .5; cursor: not-allowed; }
    .toolbar, .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .issue-list { list-style: none; padding: 0; }
    .issue-list li { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding: 10px 0; }
    .issue-title { border: 0; background: none; color: #1558a6; font-size: 1rem; text-decoration: underline; }
    .badge { background: #e8eef8; border-radius: 12px; padding: 4px 8px; }
    .secondary { background: #f2f2f2; border: 1px solid #ccc; }
    .message { padding: 10px; border-radius: 6px; }
    .error { background: #ffe8e8; color: #8a1111; }
    .success { background: #e7f7e9; color: #145a20; }
    .details { background: #fafcff; }
  `]
})
export class App {
  private http = inject(HttpClient);

  username = '';
  password = '';
  title = '';
  description = '';
  search = '';
  statusFilter = 'ALL';
  assignee = '';
  commentText = '';

  issues = signal<Issue[]>([]);
  selectedIssue = signal<Issue | null>(null);
  comments = signal<ActivityItem[]>([]);
  history = signal<ActivityItem[]>([]);
  loggedIn = signal(false);
  loading = signal(false);
  error = signal('');
  success = signal('');

  private options() {
    return {
      headers: new HttpHeaders({
        Authorization: 'Basic ' + btoa(`${this.username}:${this.password}`)
      })
    };
  }

  private fail = () => {
    this.loading.set(false);
    this.error.set('That did not work. Check your input and permissions.');
    this.success.set('');
  };

  visibleIssues(): Issue[] {
    return this.issues().filter(issue =>
      this.statusFilter === 'ALL' || issue.status === this.statusFilter
    );
  }

  register() {
    if (!this.username.trim() || this.password.length < 8) {
      this.error.set('Enter a username and a password of at least 8 characters.');
      return;
    }

    this.loading.set(true);
    this.http.post<void>('/api/register', {
      username: this.username,
      password: this.password
    }).subscribe({
      next: () => this.load(),
      error: this.fail
    });
  }

  load() {
    const q = this.search.trim();
    const url = q ? `/api/issues?q=${encodeURIComponent(q)}` : '/api/issues';

    this.loading.set(true);
    this.http.get<Issue[]>(url, this.options()).subscribe({
      next: list => {
        this.issues.set(list);
        this.loggedIn.set(true);
        this.loading.set(false);
        this.error.set('');
      },
      error: this.fail
    });
  }

  clearSearch() {
    this.search = '';
    this.load();
  }

  add() {
    this.loading.set(true);
    this.http.post<Issue>('/api/issues', {
      title: this.title.trim(),
      description: this.description.trim()
    }, this.options()).subscribe({
      next: () => {
        this.title = '';
        this.description = '';
        this.success.set('Issue created.');
        this.load();
      },
      error: this.fail
    });
  }

  openIssue(issue: Issue) {
    this.selectedIssue.set(issue);
    this.assignee = issue.assignee ?? '';
    this.error.set('');
    this.loadDetails(issue.id);
  }

  closeDetails() {
    this.selectedIssue.set(null);
    this.comments.set([]);
    this.history.set([]);
  }

  private loadDetails(issueId: number) {
    this.http.get<ActivityItem[]>(`/api/issues/${issueId}/comments`, this.options())
      .subscribe({
        next: items => this.comments.set(items),
        error: this.fail
      });

    this.http.get<ActivityItem[]>(`/api/issues/${issueId}/history`, this.options())
      .subscribe({
        next: items => this.history.set(items),
        error: this.fail
      });
  }

  changeStatus(issue: Issue, status: string) {
    this.loading.set(true);
    this.http.patch<Issue>(`/api/issues/${issue.id}`, { status }, this.options())
      .subscribe({
        next: updated => {
          this.updateIssue(updated);
          this.success.set('Status updated.');
          this.loading.set(false);
          this.loadDetails(issue.id);
        },
        error: this.fail
      });
  }

  assign(issue: Issue) {
    this.loading.set(true);
    this.http.patch<Issue>(`/api/issues/${issue.id}`, {
      assignee: this.assignee.trim()
    }, this.options()).subscribe({
      next: updated => {
        this.updateIssue(updated);
        this.success.set('Issue assigned.');
        this.loading.set(false);
        this.loadDetails(issue.id);
      },
      error: this.fail
    });
  }

  addComment(issue: Issue) {
    const text = this.commentText.trim();
    if (!text) return;

    this.loading.set(true);
    this.http.post<ActivityItem>(
      `/api/issues/${issue.id}/comments`,
      { text },
      this.options()
    ).subscribe({
      next: () => {
        this.commentText = '';
        this.success.set('Comment added.');
        this.loading.set(false);
        this.loadDetails(issue.id);
      },
      error: this.fail
    });
  }

  private updateIssue(updated: Issue) {
    this.issues.update(list =>
      list.map(issue => issue.id === updated.id ? updated : issue)
    );
    this.selectedIssue.set(updated);
  }

  logout() {
    this.loggedIn.set(false);
    this.selectedIssue.set(null);
    this.issues.set([]);
    this.comments.set([]);
    this.history.set([]);
    this.username = '';
    this.password = '';
  }
}