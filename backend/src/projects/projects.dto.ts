import { IsIn, IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IsDateOnly } from '../common/validators.js';
import { PROJECT_STATUSES, ProjectStatus } from '../common/rules.js';

export class CreateProjectDto {
  @IsString() @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' }) @MaxLength(80, { message: 'El nombre admite máximo 80 caracteres.' }) name: string;
  @IsOptional() @IsString() @MaxLength(500, { message: 'La descripción admite máximo 500 caracteres.' }) description?: string;
  @IsDateOnly() startDate: string;
  @IsDateOnly() endDate: string;
  /** Solo el administrador lo define; un líder siempre queda como líder de lo que crea. */
  @IsOptional() @IsInt() leaderId?: number;
}

export class UpdateProjectDto extends CreateProjectDto {
  @IsOptional() @IsIn(PROJECT_STATUSES, { message: 'Estado de proyecto no válido.' }) status?: ProjectStatus;
}

export class AddMemberDto {
  @IsInt({ message: 'userId debe ser un entero.' }) userId: number;
}

export class ProjectQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsIn(PROJECT_STATUSES, { message: 'Estado de proyecto no válido.' }) status?: ProjectStatus;
}
