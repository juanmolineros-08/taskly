import { Column, CreateDateColumn, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';
import { ProjectStatus } from '../common/rules.js';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn() id: number;
  @Column({ length: 80 }) name: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' }) status: ProjectStatus;
  @Column({ name: 'leader_id' }) leaderId: number;
  @Column({ name: 'start_date', type: 'date' }) startDate: string;
  @Column({ name: 'end_date', type: 'date' }) endDate: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}

@Entity('project_members')
export class ProjectMember {
  @PrimaryColumn({ name: 'project_id' }) projectId: number;
  @PrimaryColumn({ name: 'user_id' }) userId: number;
  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' }) joinedAt: Date;
}
