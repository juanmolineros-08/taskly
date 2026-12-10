import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { clean } from './http-utils';
import { Task, TaskFilters, TaskHistory, TaskInput, TaskStatus } from './models';

export interface TaskView extends Task {
  projectName: string;
  assigneeName: string | null;
  overdue: boolean;
  canEdit: boolean;
  canChangeStatus: boolean;
}

export interface TaskDetail {
  task: TaskView;
  history: (TaskHistory & { userName: string })[];
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private url = `${API_URL}/tasks`;

  list(f: Partial<TaskFilters> = {}): Observable<TaskView[]> {
    return this.http.get<TaskView[]>(this.url, { params: clean(f) });
  }

  get(id: number): Observable<TaskDetail> {
    return this.http.get<TaskDetail>(`${this.url}/${id}`);
  }

  create(i: TaskInput): Observable<TaskView> {
    return this.http.post<TaskView>(this.url, i);
  }

  update(id: number, i: TaskInput): Observable<TaskView> {
    const { projectId: _projectId, ...body } = i; // el proyecto de una tarea no cambia
    return this.http.patch<TaskView>(`${this.url}/${id}`, body);
  }

  changeStatus(id: number, status: TaskStatus): Observable<TaskView> {
    return this.http.patch<TaskView>(`${this.url}/${id}/status`, { status });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
