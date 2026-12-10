import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project, ProjectMember } from '../entities/project.entity.js';
import { Task, TaskHistory } from '../entities/task.entity.js';
import { User } from '../entities/user.entity.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

@Module({ imports: [TypeOrmModule.forFeature([Task, TaskHistory, Project, ProjectMember, User])], controllers: [TasksController], providers: [TasksService] })
export class TasksModule {}
