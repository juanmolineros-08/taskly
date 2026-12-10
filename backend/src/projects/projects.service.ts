import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AuthUser, canManage } from '../common/auth-user.js';
import { today } from '../common/dates.js';
import { Project, ProjectMember } from '../entities/project.entity.js';
import { Task } from '../entities/task.entity.js';
import { User } from '../entities/user.entity.js';
import { publicUser } from '../auth/auth.service.js';
import { AddMemberDto, CreateProjectDto, ProjectQueryDto, UpdateProjectDto } from './projects.dto.js';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(ProjectMember) private members: Repository<ProjectMember>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Task) private tasks: Repository<Task>,
    private ds: DataSource,
  ) {}

  async list(user: AuthUser, f: ProjectQueryDto) {
    const qb = this.projects.createQueryBuilder('p').orderBy('p.id', 'ASC');
    if (user.role !== 'ADMIN')
      qb.where('(p.leaderId = :uid OR EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = p.id AND m.user_id = :uid))', { uid: user.id });
    if (f.status) qb.andWhere('p.status = :s', { s: f.status });
    if (f.q?.trim()) qb.andWhere('(p.name ILIKE :q OR p.description ILIKE :q)', { q: `%${f.q.trim().replace(/[\\%_]/g, '\\$&')}%` });
    return this.summaries(await qb.getMany());
  }

  async get(id: number, user: AuthUser) {
    const p = await this.findVisible(id, user);
    const [project] = await this.summaries([p]);
    return { project, members: await this.membersOf(id) };
  }

  async create(dto: CreateProjectDto, user: AuthUser) {
    const leaderId = user.role === 'LEADER' ? user.id : dto.leaderId;
    if (!leaderId) throw new BadRequestException('Debes indicar el líder del proyecto.');
    await this.validate(dto, leaderId);
    return this.ds.transaction(async (m) => {
      const p = await m.save(Project, m.create(Project, { name: dto.name.trim(), description: dto.description?.trim() ?? '', status: 'ACTIVE', leaderId, startDate: dto.startDate, endDate: dto.endDate }));
      await m.insert(ProjectMember, { projectId: p.id, userId: leaderId });
      return p;
    });
  }

  async update(id: number, dto: UpdateProjectDto, user: AuthUser) {
    const p = await this.findVisible(id, user);
    if (!canManage(user, p)) throw new ForbiddenException('No tienes permiso para editar este proyecto.');
    const leaderId = dto.leaderId ?? p.leaderId;
    if (leaderId !== p.leaderId && user.role !== 'ADMIN') throw new ForbiddenException('Solo el administrador puede cambiar el líder.');
    await this.validate(dto, leaderId);
    const outside = await this.tasks.createQueryBuilder('t')
      .where('t.projectId = :id AND (t.dueDate < :s OR t.dueDate > :e)', { id, s: dto.startDate, e: dto.endDate }).getCount();
    if (outside) throw new BadRequestException(`Hay ${outside} tarea(s) con fecha límite fuera de las nuevas fechas del proyecto.`);
    return this.ds.transaction(async (m) => {
      Object.assign(p, { name: dto.name.trim(), description: dto.description?.trim() ?? '', status: dto.status ?? p.status, leaderId, startDate: dto.startDate, endDate: dto.endDate });
      await m.save(Project, p);
      await m.query('INSERT INTO project_members (project_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, leaderId]);
      return p;
    });
  }

  async remove(id: number, user: AuthUser) {
    const p = await this.findVisible(id, user);
    if (!canManage(user, p)) throw new ForbiddenException('No tienes permiso para eliminar este proyecto.');
    if (await this.tasks.countBy({ projectId: id })) throw new ConflictException('No se puede eliminar un proyecto que tiene tareas. Elimina las tareas primero.');
    await this.projects.delete(id);
  }

  async addMember(id: number, dto: AddMemberDto, user: AuthUser) {
    const p = await this.findVisible(id, user);
    if (!canManage(user, p)) throw new ForbiddenException('No tienes permiso para gestionar integrantes.');
    const u = await this.users.findOneBy({ id: dto.userId });
    if (!u || !u.active) throw new NotFoundException('El usuario no existe o está inactivo.');
    if (await this.members.existsBy({ projectId: id, userId: u.id })) throw new ConflictException('El usuario ya es integrante del proyecto.');
    await this.members.insert({ projectId: id, userId: u.id });
    return publicUser(u);
  }

  async removeMember(id: number, userId: number, user: AuthUser) {
    const p = await this.findVisible(id, user);
    if (!canManage(user, p)) throw new ForbiddenException('No tienes permiso para gestionar integrantes.');
    if (!(await this.members.existsBy({ projectId: id, userId }))) throw new NotFoundException('El usuario no es integrante del proyecto.');
    if (p.leaderId === userId) throw new ConflictException('No se puede quitar al líder del proyecto.');
    const open = await this.tasks.createQueryBuilder('t').where('t.projectId = :id AND t.assigneeId = :uid AND t.status <> :d', { id, uid: userId, d: 'DONE' }).getCount();
    if (open) throw new ConflictException(`El integrante tiene ${open} tarea(s) abiertas en este proyecto. Reasígnalas primero.`);
    await this.members.delete({ projectId: id, userId });
  }

  // ---- internos ----
  private async validate(dto: CreateProjectDto, leaderId: number) {
    if (dto.endDate < dto.startDate) throw new BadRequestException('La fecha de fin no puede ser anterior a la de inicio.');
    const l = await this.users.findOneBy({ id: leaderId });
    if (!l || !l.active || l.role === 'MEMBER') throw new BadRequestException('El líder debe ser un usuario activo con rol Líder o Administrador.');
  }

  private async findVisible(id: number, user: AuthUser): Promise<Project> {
    const p = await this.projects.findOneBy({ id });
    if (!p) throw new NotFoundException('El proyecto no existe.');
    if (user.role !== 'ADMIN' && p.leaderId !== user.id && !(await this.members.existsBy({ projectId: id, userId: user.id })))
      throw new ForbiddenException('No tienes acceso a este proyecto.');
    return p;
  }

  private async membersOf(projectId: number) {
    const rows = await this.users.createQueryBuilder('u').innerJoin(ProjectMember, 'm', 'm.userId = u.id').where('m.projectId = :projectId', { projectId }).orderBy('u.id').getMany();
    return rows.map(publicUser);
  }

  private async summaries(projects: Project[]) {
    if (!projects.length) return [];
    const ids = projects.map((p) => p.id);
    const stats: { project_id: number; total: number; done: number; overdue: number }[] = await this.ds.query(
      `SELECT project_id, COUNT(*)::int total, COUNT(*) FILTER (WHERE status='DONE')::int done,
              COUNT(*) FILTER (WHERE status<>'DONE' AND due_date < $2::date)::int overdue
         FROM tasks WHERE project_id = ANY($1) GROUP BY project_id`, [ids, today()]);
    const mem: { project_id: number; c: number }[] = await this.ds.query('SELECT project_id, COUNT(*)::int c FROM project_members WHERE project_id = ANY($1) GROUP BY project_id', [ids]);
    const leaders = new Map((await this.users.findBy({ id: In([...new Set(projects.map((p) => p.leaderId))]) })).map((u) => [u.id, u.name]));
    return projects.map((p) => {
      const s = stats.find((x) => x.project_id === p.id);
      const total = s?.total ?? 0, done = s?.done ?? 0;
      return {
        ...p, leaderName: leaders.get(p.leaderId) ?? '—', totalTasks: total, doneTasks: done, overdueTasks: s?.overdue ?? 0,
        memberCount: mem.find((x) => x.project_id === p.id)?.c ?? 0, progress: total ? Math.round((done / total) * 100) : 0,
      };
    });
  }
}
