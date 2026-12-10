import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Priority, TaskStatus } from '../common/rules.js';
import { Project } from './project.entity.js';
import { User } from './user.entity.js';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'project_id' }) projectId: number;
  @ManyToOne(() => Project, { nullable: false }) @JoinColumn({ name: 'project_id' }) project: Project;
  @Column({ length: 100 }) title: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ type: 'varchar', length: 20, default: 'PENDING' }) status: TaskStatus;
  @Column({ type: 'varchar', length: 10, default: 'MEDIUM' }) priority: Priority;
  @Column({ name: 'assignee_id', type: 'int', nullable: true }) assigneeId: number | null;
  @ManyToOne(() => User, { nullable: true }) @JoinColumn({ name: 'assignee_id' }) assignee: User | null;
  @Column({ name: 'due_date', type: 'date' }) dueDate: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}

@Entity('task_history')
export class TaskHistory {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'task_id' }) taskId: number;
  @Column({ name: 'from_status', type: 'varchar', length: 20, nullable: true }) fromStatus: TaskStatus | null;
  @Column({ name: 'to_status', type: 'varchar', length: 20 }) toStatus: TaskStatus;
  @Column({ name: 'changed_by' }) changedBy: number;
  @CreateDateColumn({ name: 'changed_at', type: 'timestamptz' }) changedAt: Date;
}
