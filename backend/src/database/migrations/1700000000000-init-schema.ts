import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1700000000000 implements MigrationInterface {
  name = 'InitSchema1700000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE users (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(100) NOT NULL,
        email         VARCHAR(150) NOT NULL UNIQUE,
        password_hash VARCHAR(100) NOT NULL,
        role          VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN','LEADER','MEMBER')),
        active        BOOLEAN      NOT NULL DEFAULT TRUE,
        created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
      );
      CREATE TABLE projects (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(80) NOT NULL,
        description TEXT        NOT NULL DEFAULT '',
        status      VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PAUSED','CLOSED')),
        leader_id   INT         NOT NULL REFERENCES users(id),
        start_date  DATE        NOT NULL,
        end_date    DATE        NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT ck_projects_dates CHECK (end_date >= start_date)
      );
      CREATE TABLE project_members (
        project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id    INT NOT NULL REFERENCES users(id),
        joined_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (project_id, user_id)
      );
      CREATE TABLE task_statuses (
        code       VARCHAR(20) PRIMARY KEY,
        label      VARCHAR(40) NOT NULL,
        sort_order INT NOT NULL
      );
      INSERT INTO task_statuses (code, label, sort_order) VALUES
        ('PENDING','Pendiente',1),('IN_PROGRESS','En progreso',2),('IN_REVIEW','En revisión',3),('DONE','Completada',4);
      CREATE TABLE tasks (
        id          SERIAL PRIMARY KEY,
        project_id  INT          NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
        title       VARCHAR(100) NOT NULL,
        description TEXT         NOT NULL DEFAULT '',
        status      VARCHAR(20)  NOT NULL DEFAULT 'PENDING' REFERENCES task_statuses(code),
        priority    VARCHAR(10)  NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH')),
        assignee_id INT          REFERENCES users(id),
        due_date    DATE         NOT NULL,
        created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
        -- el responsable debe ser integrante del proyecto (si se quita al integrante, queda sin asignar)
        CONSTRAINT fk_tasks_assignee_member FOREIGN KEY (project_id, assignee_id)
          REFERENCES project_members (project_id, user_id) ON DELETE SET NULL (assignee_id)
      );
      CREATE TABLE task_history (
        id          SERIAL PRIMARY KEY,
        task_id     INT         NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        from_status VARCHAR(20) REFERENCES task_statuses(code),
        to_status   VARCHAR(20) NOT NULL REFERENCES task_statuses(code),
        changed_by  INT         NOT NULL REFERENCES users(id),
        changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX ix_tasks_project  ON tasks (project_id);
      CREATE INDEX ix_tasks_assignee ON tasks (assignee_id);
      CREATE INDEX ix_tasks_status   ON tasks (status);
      CREATE INDEX ix_tasks_due_date ON tasks (due_date);
      CREATE INDEX ix_history_task   ON task_history (task_id);
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE task_history, tasks, task_statuses, project_members, projects, users CASCADE;`);
  }
}
