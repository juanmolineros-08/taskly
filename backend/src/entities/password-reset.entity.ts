import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Código de recuperación vigente de un usuario (uno por usuario; se guarda solo su hash). */
@Entity('password_resets')
export class PasswordReset {
  @PrimaryColumn({ name: 'user_id' }) userId: number;
  @Column({ name: 'code_hash', length: 100 }) codeHash: string;
  @Column({ name: 'expires_at', type: 'timestamptz' }) expiresAt: Date;
  @Column({ default: 0 }) attempts: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
}
