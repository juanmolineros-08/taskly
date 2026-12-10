import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_URL } from './config';
import { clean } from './http-utils';
import { Project, ProjectFilters, ProjectInput, User } from './models';

export interface ProjectSummary extends Project {
  leaderName: string;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  memberCount: number;
  progress: number; // 0-100
}

export interface ProjectDetail {
  project: ProjectSummary;
  members: User[];
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private url = `${API_URL}/projects`;

  list(f: Partial<ProjectFilters> = {}): Observable<ProjectSummary[]> {
    return this.http.get<ProjectSummary[]>(this.url, { params: clean(f) });
  }

  get(id: number): Observable<ProjectDetail> {
    return this.http.get<ProjectDetail>(`${this.url}/${id}`);
  }

  create(i: ProjectInput): Observable<Project> {
    const { status: _status, ...body } = i; // el estado inicial siempre es ACTIVE
    return this.http.post<Project>(this.url, body);
  }

  update(id: number, i: ProjectInput): Observable<Project> {
    return this.http.patch<Project>(`${this.url}/${id}`, i);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  addMember(projectId: number, userId: number): Observable<void> {
    return this.http.post(`${this.url}/${projectId}/members`, { userId }).pipe(map(() => undefined));
  }

  removeMember(projectId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${projectId}/members/${userId}`);
  }
}
