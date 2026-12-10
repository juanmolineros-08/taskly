import { Role } from './rules.js';

export interface AuthUser {
  id: number;
  name: string;
  role: Role;
}

export const canManage = (u: AuthUser, p: { leaderId: number }): boolean =>
  u.role === 'ADMIN' || (u.role === 'LEADER' && p.leaderId === u.id);
