import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/auth-user.js';
import { User } from '../entities/user.entity.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, @InjectRepository(User) private users: Repository<User>) {
    super({ jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), secretOrKey: config.getOrThrow<string>('JWT_SECRET') });
  }

  /** Revalida contra la BD: un usuario desactivado pierde acceso aunque su token no haya expirado. */
  async validate(payload: { sub: number }): Promise<AuthUser> {
    const u = await this.users.findOneBy({ id: payload.sub });
    if (!u || !u.active) throw new UnauthorizedException('Sesión inválida.');
    return { id: u.id, name: u.name, role: u.role };
  }
}
