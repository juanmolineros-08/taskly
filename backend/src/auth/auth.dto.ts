import { IsEmail, IsIn, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';
import { ROLES, Role } from '../common/rules.js';

const PASSWORD_MSG = 'La contraseña debe tener entre 8 y 72 caracteres.';

export class LoginDto {
  @IsEmail({}, { message: 'El correo no es válido.' }) email: string;
  @IsString({ message: 'La contraseña es obligatoria.' }) @MinLength(1, { message: 'La contraseña es obligatoria.' }) @MaxLength(100, { message: 'La contraseña no es válida (máximo 100 caracteres).' }) password: string;
}

export class RegisterDto {
  @IsString() @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres.' }) @MaxLength(100) name: string;
  @IsEmail({}, { message: 'El correo no es válido.' }) @MaxLength(150) email: string;
  @IsString() @MinLength(8, { message: PASSWORD_MSG }) @MaxLength(72, { message: PASSWORD_MSG }) password: string;
}

/** Alta de usuario hecha por el administrador (puede elegir el rol). */
export class CreateUserDto extends RegisterDto {
  @IsIn(ROLES, { message: 'El rol no es válido.' }) role: Role;
}

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'El correo no es válido.' }) email: string;
}

export class ResetPasswordDto {
  @IsEmail({}, { message: 'El correo no es válido.' }) email: string;
  @IsString() @Length(6, 6, { message: 'El código tiene 6 dígitos.' }) @Matches(/^\d{6}$/, { message: 'El código tiene 6 dígitos.' }) code: string;
  @IsString() @MinLength(8, { message: PASSWORD_MSG }) @MaxLength(72, { message: PASSWORD_MSG }) newPassword: string;
}
