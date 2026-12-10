import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../common/auth-user.js';
import { CurrentUser, Roles } from '../common/decorators.js';
import { ChangeStatusDto, CreateTaskDto, TaskQueryDto, UpdateTaskDto } from './tasks.dto.js';
import { TasksService } from './tasks.service.js';

@ApiTags('tasks') @ApiBearerAuth() @Controller('tasks')
export class TasksController {
  constructor(private svc: TasksService) {}

  @Get() list(@CurrentUser() u: AuthUser, @Query() q: TaskQueryDto) { return this.svc.list(u, q); }
  @Post() @Roles('ADMIN', 'LEADER') create(@Body() dto: CreateTaskDto, @CurrentUser() u: AuthUser) { return this.svc.create(dto, u); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser) { return this.svc.get(id, u); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto, @CurrentUser() u: AuthUser) { return this.svc.update(id, dto, u); }
  @Patch(':id/status') changeStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: ChangeStatusDto, @CurrentUser() u: AuthUser) { return this.svc.changeStatus(id, dto, u); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser) { return this.svc.remove(id, u); }
}
