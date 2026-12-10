import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project, ProjectMember } from '../entities/project.entity.js';
import { Task } from '../entities/task.entity.js';
import { User } from '../entities/user.entity.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';

@Module({ imports: [TypeOrmModule.forFeature([Project, ProjectMember, User, Task])], controllers: [ProjectsController], providers: [ProjectsService] })
export class ProjectsModule {}
