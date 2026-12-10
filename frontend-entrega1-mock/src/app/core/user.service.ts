import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MockDb } from './mock-db.service';
import { User } from './models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private db = inject(MockDb);

  list(): Observable<User[]> {
    return this.db.run(() => this.db.users);
  }
}
