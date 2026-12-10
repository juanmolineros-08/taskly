import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { Repository } from 'typeorm';
import { PasswordReset } from '../entities/password-reset.entity.js';
import { User } from '../entities/user.entity.js';
import { Role } from '../common/rules.js';
import { RateLimiter } from '../common/rate-limiter.js';
import { MailService } from '../mail/mail.service.js';
import { CreateUserDto, ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './auth.dto.js';

export const publicUser = (u: User) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active });

const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const MIN = 60_000;
const key = (...p: string[]) => p.join(':').toLowerCase();
const BAD_CODE = 'El código no es válido o ya venció. Solicita uno nuevo.';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(PasswordReset) private resets: Repository<PasswordReset>,
    private jwt: JwtService,
    private mail: MailService,
    private limiter: RateLimiter,
  ) {}

  private async session(u: User) {
    return { accessToken: await this.jwt.signAsync({ sub: u.id, role: u.role }), user: publicUser(u) };
  }

  /** Tras 5 intentos fallidos con el mismo correo desde la misma IP, se bloquea 15 minutos (un login correcto reinicia la cuenta). */
  async login(dto: LoginDto, ip: string) {
    const k = key('login', ip, dto.email);
    this.limiter.assertAllowed(k, 5, 15 * MIN);
    const u = await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('LOWER(u.email) = LOWER(:e)', { e: dto.email }).getOne();
    // Mismo mensaje para usuario inexistente, inactivo o contraseña errónea (no revela cuál falló).
    const ok = u && u.active && (await bcrypt.compare(dto.password, u.passwordHash));
    if (!u || !ok) {
      this.limiter.record(k, 15 * MIN);
      throw new UnauthorizedException('Credenciales inválidas.');
    }
    this.limiter.clear(k);
    return this.session(u);
  }

  /** Crea un usuario activo. El correo es único sin distinguir mayúsculas. */
  async createUser(dto: RegisterDto, role: Role): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.createQueryBuilder('u').where('LOWER(u.email) = :e', { e: email }).getExists())
      throw new ConflictException('Ya existe una cuenta con ese correo.');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.users.save(this.users.create({ name: dto.name.trim(), email, passwordHash, role, active: true }));
  }

  /** Registro público: siempre con rol Integrante. */
  async register(dto: RegisterDto, ip: string) {
    this.limiter.consume(key('register', ip), 30, 60 * MIN);
    return this.session(await this.createUser(dto, 'MEMBER'));
  }

  /** Alta por el administrador. */
  async createByAdmin(dto: CreateUserDto) {
    return publicUser(await this.createUser(dto, dto.role));
  }

  /** Genera un código de 6 dígitos y lo envía por correo. Responde igual exista o no la cuenta. */
  async forgotPassword({ email }: ForgotPasswordDto, ip: string) {
    this.limiter.consume(key('forgot', ip), 20, 15 * MIN);
    this.limiter.consume(key('forgot', ip, email), 3, 15 * MIN);
    const u = await this.users.createQueryBuilder('u').where('LOWER(u.email) = LOWER(:e)', { e: email }).getOne();
    if (u && u.active) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await this.resets.save({ userId: u.id, codeHash: await bcrypt.hash(code, 10), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000), attempts: 0 });
      await this.mail.send(
        u.email,
        'Código para restablecer tu contraseña',
        `Hola ${u.name},\n\nTu código de verificación es: ${code}\nVence en ${CODE_MINUTES} minutos. Si no lo solicitaste, ignora este mensaje.`,
      );
    }
    return { message: 'Si el correo está registrado, te enviamos un código de verificación.' };
  }

  async resetPassword(dto: ResetPasswordDto, ip: string) {
    this.limiter.consume(key('reset', ip, dto.email), 10, 15 * MIN);
    const u = await this.users.createQueryBuilder('u').where('LOWER(u.email) = LOWER(:e)', { e: dto.email }).getOne();
    const r = u && u.active ? await this.resets.findOneBy({ userId: u.id }) : null;
    if (!u || !r || r.expiresAt.getTime() < Date.now() || r.attempts >= MAX_ATTEMPTS) throw new BadRequestException(BAD_CODE);
    if (!(await bcrypt.compare(dto.code, r.codeHash))) {
      await this.resets.update({ userId: u.id }, { attempts: r.attempts + 1 });
      throw new BadRequestException(BAD_CODE);
    }
    await this.users.update(u.id, { passwordHash: await bcrypt.hash(dto.newPassword, 10) });
    await this.resets.delete({ userId: u.id });
    return { message: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }

  me(id: number) {
    return this.users.findOneByOrFail({ id }).then(publicUser);
  }
}
