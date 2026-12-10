import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { PRIORITIES, Priority, TASK_STATUSES, TaskStatus } from '../common/rules.js';
import { IsDateOnly } from '../common/validators.js';

export class CreateTaskDto {
  @IsInt({ message: 'projectId debe ser un entero.' }) projectId: number;
  @IsString() @MinLength(3, { message: 'El título debe tener al menos 3 caracteres.' }) @MaxLength(100, { message: 'El título admite máximo 100 caracteres.' }) title: string;
  @IsOptional() @IsString() @MaxLength(500, { message: 'La descripción admite máximo 500 caracteres.' }) description?: string;
  @IsOptional() @IsIn(PRIORITIES, { message: 'Prioridad no válida.' }) priority?: Priority;
  @IsOptional() @IsInt({ message: 'assigneeId debe ser un entero o null.' }) assigneeId?: number | null;
  @IsDateOnly() dueDate: string;
}

/** El proyecto de una tarea no se cambia. */
export class UpdateTaskDto {
  @IsString() @MinLength(3, { message: 'El título debe tener al menos 3 caracteres.' }) @MaxLength(100, { message: 'El título admite máximo 100 caracteres.' }) title: string;
  @IsOptional() @IsString() @MaxLength(500, { message: 'La descripción admite máximo 500 caracteres.' }) description?: string;
  @IsIn(PRIORITIES, { message: 'Prioridad no válida.' }) priority: Priority;
  @IsOptional() @IsInt({ message: 'assigneeId debe ser un entero o null.' }) assigneeId?: number | null;
  @IsDateOnly() dueDate: string;
}

export class ChangeStatusDto {
  @IsIn(TASK_STATUSES, { message: 'Estado de tarea no válido.' }) status: TaskStatus;
}

export class TaskQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) projectId?: number;
  /** 0 = sin asignar */
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) assigneeId?: number;
  @IsOptional() @IsIn(TASK_STATUSES, { message: 'Estado de tarea no válido.' }) status?: TaskStatus;
  @IsOptional() @IsIn(PRIORITIES, { message: 'Prioridad no válida.' }) priority?: Priority;
  @IsOptional() @IsDateOnly() from?: string;
  @IsOptional() @IsDateOnly() to?: string;
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() overdueOnly?: boolean;
}
