import { MigrationInterface, QueryRunner } from 'typeorm';

export class PasswordResets1700000000001 implements MigrationInterface {
  name = 'PasswordResets1700000000001';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE password_resets (
        user_id    INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        code_hash  VARCHAR(100) NOT NULL,
        expires_at TIMESTAMPTZ  NOT NULL,
        attempts   INT          NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
      );
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE password_resets;');
  }
}
