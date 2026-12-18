import { Component, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface Issue { id: number; title: string; status: string; createdBy: string; }

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
    <h1>Issues</h1>
    <p role="alert">{{ error() }}</p>
    @if (!loggedIn()) {
      <input [(ngModel)]="username" placeholder="Username">
      <input [(ngModel)]="password" type="password" placeholder="Password (8+ characters)">
      <button (click)="load()">Log in</button>
      <button (click)="register()">Create account</button>
    } @else {
      <input [(ngModel)]="title" placeholder="What is broken?">
      <button (click)="add()" [disabled]="!title.trim()">Add issue</button>
      <ul>
        @for (i of issues(); track i.id) {
          <li>#{{ i.id }} {{ i.title }} ({{ i.status }}, by {{ i.createdBy }})
            @if (i.status !== 'CLOSED') { <button (click)="close(i)">Close</button> }
          </li>
        } @empty { <li>No issues yet. Add the first one above.</li> }
      </ul>
    }`
})
export class App {
  private http = inject(HttpClient);
  username = ''; password = ''; title = '';
  issues = signal<Issue[]>([]);
  loggedIn = signal(false);
  error = signal('');

  private options() {
    return { headers: new HttpHeaders({ Authorization: 'Basic ' + btoa(`${this.username}:${this.password}`) }) };
  }
  private fail = () => this.error.set('That did not work. Check your input and permissions.');

  register() {
    this.http.post('/api/register', { username: this.username, password: this.password })
      .subscribe({ next: () => this.load(), error: this.fail });
  }
  load() {
    this.http.get<Issue[]>('/api/issues', this.options()).subscribe({
      next: list => { this.issues.set(list); this.loggedIn.set(true); this.error.set(''); },
      error: this.fail
    });
  }
  add() {
    this.http.post('/api/issues', { title: this.title }, this.options())
      .subscribe({ next: () => { this.title = ''; this.load(); }, error: this.fail });
  }
  close(i: Issue) {
    this.http.patch(`/api/issues/${i.id}`, { status: 'CLOSED' }, this.options())
      .subscribe({ next: () => this.load(), error: this.fail });
  }
}
