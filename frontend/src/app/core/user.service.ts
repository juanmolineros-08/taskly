import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { Role, User } from './models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  list(): Observable<User[]> {
    return this.http.get<User[]>(`${API_URL}/users`);
  }

  create(body: { name: string; email: string; password: string; role: Role }): Observable<User> {
    return this.http.post<User>(`${API_URL}/users`, body);
  }
}
