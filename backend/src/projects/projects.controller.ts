import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../common/auth-user.js';
import { CurrentUser, Roles } from '../common/decorators.js';
import { AddMemberDto, CreateProjectDto, ProjectQueryDto, UpdateProjectDto } from './projects.dto.js';
import { ProjectsService } from './projects.service.js';

@ApiTags('projects') @ApiBearerAuth() @Controller('projects')
export class ProjectsController {
  constructor(private svc: ProjectsService) {}

  @Get() list(@CurrentUser() u: AuthUser, @Query() q: ProjectQueryDto) { return this.svc.list(u, q); }
  @Post() @Roles('ADMIN', 'LEADER') create(@Body() dto: CreateProjectDto, @CurrentUser() u: AuthUser) { return this.svc.create(dto, u); }
  @Get(':id') get(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser) { return this.svc.get(id, u); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProjectDto, @CurrentUser() u: AuthUser) { return this.svc.update(id, dto, u); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser) { return this.svc.remove(id, u); }

  @Post(':id/members') addMember(@Param('id', ParseIntPipe) id: number, @Body() dto: AddMemberDto, @CurrentUser() u: AuthUser) { return this.svc.addMember(id, dto, u); }
  @Delete(':id/members/:userId') @HttpCode(204)
  removeMember(@Param('id', ParseIntPipe) id: number, @Param('userId', ParseIntPipe) userId: number, @CurrentUser() u: AuthUser) { return this.svc.removeMember(id, userId, u); }
}
