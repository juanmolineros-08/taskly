import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { DbExceptionFilter } from './common/db-exception.filter.js';
import { MailModule } from './mail/mail.module.js';
import { JwtAuthGuard, RolesGuard } from './common/guards.js';
import { validateEnv } from './config/env.js';
import { dbOptions } from './database/db-config.js';
import { ProjectsModule } from './projects/projects.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => dbOptions({ DB_HOST: c.get('DB_HOST'), DB_PORT: c.get('DB_PORT'), DB_USER: c.get('DB_USER'), DB_PASSWORD: c.get('DB_PASSWORD'), DB_NAME: c.get('DB_NAME') }),
    }),
    MailModule, AuthModule, UsersModule, ProjectsModule, TasksModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard }, // todo es privado salvo @Public()
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: DbExceptionFilter },
  ],
})
export class AppModule {}
