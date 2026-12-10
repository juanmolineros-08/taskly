import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from '../auth/auth.dto.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthService, publicUser } from '../auth/auth.service.js';
import { Roles } from '../common/decorators.js';
import { User } from '../entities/user.entity.js';

@ApiTags('users') @ApiBearerAuth() @Controller('users')
export class UsersController {
  constructor(@InjectRepository(User) private users: Repository<User>, private auth: AuthService) {}

  @Get()
  async list() {
    return (await this.users.find({ order: { id: 'ASC' } })).map(publicUser);
  }

  @Post() @Roles('ADMIN')
  create(@Body() dto: CreateUserDto) {
    return this.auth.createByAdmin(dto);
  }
}

@Module({ imports: [TypeOrmModule.forFeature([User]), AuthModule], controllers: [UsersController] })
export class UsersModule {}
