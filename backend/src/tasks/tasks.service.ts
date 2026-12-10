import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AuthUser, canManage } from '../common/auth-user.js';
import { toDisplay, toLocalDate, today } from '../common/dates.js';
import { STATUS_LABEL, TRANSITIONS, TaskStatus } from '../common/rules.js';
import { Project, ProjectMember } from '../entities/project.entity.js';
import { Task, TaskHistory } from '../entities/task.entity.js';
import { User } from '../entities/user.entity.js';
import { ChangeStatusDto, CreateTaskDto, TaskQueryDto, UpdateTaskDto } from './tasks.dto.js';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private tasks: Repository<Task>,
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(ProjectMember) private members: Repository<ProjectMember>,
    @InjectRepository(TaskHistory) private history: Repository<TaskHistory>,
    @InjectRepository(User) private users: Repository<User>,
    private ds: DataSource,
  ) {}

  async list(user: AuthUser, f: TaskQueryDto) {
    if (f.from && f.to && f.from > f.to) throw new BadRequestException('"from" no puede ser posterior a "to".');
    const qb = this.baseQuery(user).orderBy('t.dueDate', 'ASC').addOrderBy('t.id', 'ASC');
    if (f.projectId) qb.andWhere('t.projectId = :pid', { pid: f.projectId });
    if (f.status) qb.andWhere('t.status = :st', { st: f.status });
    if (f.priority) qb.andWhere('t.priority = :pr', { pr: f.priority });
    if (f.assigneeId === 0) qb.andWhere('t.assigneeId IS NULL');
    else if (f.assigneeId) qb.andWhere('t.assigneeId = :aid', { aid: f.assigneeId });
    if (f.from) qb.andWhere('t.dueDate >= :from', { from: f.from });
    if (f.to) qb.andWhere('t.dueDate <= :to', { to: f.to });
    if (f.overdueOnly) qb.andWhere('t.status <> :done AND t.dueDate < :today', { done: 'DONE', today: today() });
    if (f.q?.trim()) qb.andWhere('(t.title ILIKE :q OR t.description ILIKE :q)', { q: `%${f.q.trim().replace(/[\\%_]/g, '\\$&')}%` });
    return (await qb.getMany()).map((t) => this.view(t, user));
  }

  async get(id: number, user: AuthUser) {
    const t = await this.findScoped(id, user);
    const rows: { id: number; fromStatus: TaskStatus | null; toStatus: TaskStatus; changedBy: number; changedAt: Date; userName: string }[] = await this.history
      .createQueryBuilder('h').innerJoin(User, 'u', 'u.id = h.changedBy')
      .select(['h.id AS id', 'h.taskId AS "taskId"', 'h.fromStatus AS "fromStatus"', 'h.toStatus AS "toStatus"', 'h.changedBy AS "changedBy"', 'h.changedAt AS "changedAt"', 'u.name AS "userName"'])
      .where('h.taskId = :id', { id }).orderBy('h.changedAt', 'ASC').addOrderBy('h.id', 'ASC').getRawMany();
    return { task: this.view(t, user), history: rows };
  }

  async create(dto: CreateTaskDto, user: AuthUser) {
    const p = await this.projects.findOneBy({ id: dto.projectId });
    if (!p) throw new NotFoundException('El proyecto no existe.');
    if (!canManage(user, p)) throw new ForbiddenException('No tienes permiso para crear tareas en este proyecto.');
    if (p.status === 'CLOSED') throw new ConflictException('El proyecto está cerrado: no admite nuevas tareas.');
    await this.validate(p, dto.dueDate, today(), dto.assigneeId ?? null);
    const id = await this.ds.transaction(async (m) => {
      const t = await m.save(Task, m.create(Task, {
        projectId: p.id, title: dto.title.trim(), description: dto.description?.trim() ?? '', status: 'PENDING',
        priority: dto.priority ?? 'MEDIUM', assigneeId: dto.assigneeId ?? null, dueDate: dto.dueDate,
      }));
      await this.log(m, t.id, null, 'PENDING', user.id);
      return t.id;
    });
    return this.view(await this.findScoped(id, user), user);
  }

  async update(id: number, dto: UpdateTaskDto, user: AuthUser) {
    const t = await this.findScoped(id, user);
    if (!canManage(user, t.project)) throw new ForbiddenException('No tienes permiso para editar esta tarea.');
    await this.validate(t.project, dto.dueDate, toLocalDate(t.createdAt), dto.assigneeId ?? null);
    await this.tasks.update(id, { title: dto.title.trim(), description: dto.description?.trim() ?? '', priority: dto.priority, assigneeId: dto.assigneeId ?? null, dueDate: dto.dueDate });
    return this.view(await this.findScoped(id, user), user);
  }

  async changeStatus(id: number, dto: ChangeStatusDto, user: AuthUser) {
    const t = await this.findScoped(id, user);
    if (!canManage(user, t.project) && t.assigneeId !== user.id) throw new ForbiddenException('No tienes permiso para cambiar el estado de esta tarea.');
    await this.ds.transaction(async (m) => {
      // Bloqueo de fila: evita que dos cambios simultáneos dejen un historial inconsistente.
      const cur = await m.findOne(Task, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!cur) throw new NotFoundException('La tarea no existe.');
      if (!TRANSITIONS[cur.status].includes(dto.status))
        throw new ConflictException(`Transición no permitida: de "${STATUS_LABEL[cur.status]}" a "${STATUS_LABEL[dto.status]}".`);
      await m.update(Task, id, { status: dto.status });
      await this.log(m, id, cur.status, dto.status, user.id);
    });
    return this.view(await this.findScoped(id, user), user);
  }

  async remove(id: number, user: AuthUser) {
    const t = await this.findScoped(id, user);
    if (!canManage(user, t.project)) throw new ForbiddenException('No tienes permiso para eliminar esta tarea.');
    await this.tasks.delete(id);
  }

  // ---- internos ----
  private async validate(p: Project, dueDate: string, minDate: string, assigneeId: number | null) {
    if (dueDate < minDate) throw new BadRequestException(`La fecha límite no puede ser anterior a ${minDate}.`);
    if (dueDate < p.startDate || dueDate > p.endDate)
      throw new BadRequestException(`La fecha límite debe estar entre el ${toDisplay(p.startDate)} y el ${toDisplay(p.endDate)} (fechas del proyecto).`);
    if (assigneeId !== null && !(await this.members.existsBy({ projectId: p.id, userId: assigneeId })))
      throw new ConflictException('El responsable debe ser integrante del proyecto.');
  }

  private log(m: EntityManager, taskId: number, from: TaskStatus | null, to: TaskStatus, by: number) {
    return m.insert(TaskHistory, { taskId, fromStatus: from, toStatus: to, changedBy: by });
  }

  /** Admin: todo. Líder: tareas de sus proyectos + asignadas a él. Integrante: solo las suyas. */
  private baseQuery(user: AuthUser) {
    const qb = this.tasks.createQueryBuilder('t').innerJoinAndSelect('t.project', 'p').leftJoinAndSelect('t.assignee', 'a');
    if (user.role === 'LEADER') qb.where('(t.assigneeId = :uid OR p.leaderId = :uid)', { uid: user.id });
    else if (user.role === 'MEMBER') qb.where('t.assigneeId = :uid', { uid: user.id });
    else qb.where('1=1');
    return qb;
  }

  private async findScoped(id: number, user: AuthUser): Promise<Task> {
    const t = await this.tasks.findOne({ where: { id }, relations: { project: true, assignee: true } });
    if (!t) throw new NotFoundException('La tarea no existe.');
    const inScope = user.role === 'ADMIN' || t.assigneeId === user.id || (user.role === 'LEADER' && t.project.leaderId === user.id);
    if (!inScope) throw new ForbiddenException('No tienes acceso a esta tarea.');
    return t;
  }

  private view(t: Task, user: AuthUser) {
    const { project, assignee, ...task } = t;
    const edit = canManage(user, project);
    return {
      ...task, projectName: project.name, assigneeName: assignee?.name ?? null,
      overdue: t.status !== 'DONE' && t.dueDate < today(), canEdit: edit, canChangeStatus: edit || t.assigneeId === user.id,
    };
  }
}
