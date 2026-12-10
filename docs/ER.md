# Diagrama ER

```mermaid
erDiagram
  users ||--o{ projects : "lidera (leader_id)"
  users ||--o{ project_members : "pertenece"
  projects ||--o{ project_members : "tiene"
  projects ||--o{ tasks : "contiene"
  users ||--o{ tasks : "responsable (assignee_id)"
  task_statuses ||--o{ tasks : "estado actual"
  tasks ||--o{ task_history : "registra"
  users ||--o{ task_history : "cambió (changed_by)"
  task_statuses ||--o{ task_history : "from/to"

  users {
    int id PK
    varchar name
    varchar email UK
    varchar password_hash
    varchar role "ADMIN|LEADER|MEMBER"
    boolean active
    timestamptz created_at
  }
  projects {
    int id PK
    varchar name
    text description
    varchar status "ACTIVE|PAUSED|CLOSED"
    int leader_id FK
    date start_date
    date end_date "CHECK >= start_date"
    timestamptz created_at
  }
  project_members {
    int project_id PK,FK
    int user_id PK,FK
    timestamptz joined_at
  }
  task_statuses {
    varchar code PK "PENDING|IN_PROGRESS|IN_REVIEW|DONE"
    varchar label
    int sort_order
  }
  tasks {
    int id PK
    int project_id FK
    varchar title
    text description
    varchar status FK
    varchar priority "LOW|MEDIUM|HIGH"
    int assignee_id FK "nullable"
    date due_date
    timestamptz created_at
    timestamptz updated_at
  }
  task_history {
    int id PK
    int task_id FK
    varchar from_status FK "nullable"
    varchar to_status FK
    int changed_by FK
    timestamptz changed_at
  }
```

## Restricciones clave
- `tasks (project_id, assignee_id)` → FK compuesta a `project_members (project_id, user_id)`: la BD impide asignar a quien no es integrante (con `assignee_id` NULL no aplica).
- `projects.end_date >= start_date`; `users.role`, `projects.status`, `tasks.priority` con `CHECK`.
- `ON DELETE CASCADE` en `project_members` y `task_history`; `RESTRICT` en `tasks.project_id` (no se borra un proyecto con tareas).
- Índices: `tasks(project_id)`, `tasks(assignee_id)`, `tasks(status)`, `tasks(due_date)`, `task_history(task_id)`.
- Regla "fecha límite no anterior a la creación" y transiciones de estado: validadas en el servicio (dependen de la fecha actual / de la máquina de estados).
- `task_comments` (opcional del enunciado) queda fuera de alcance (ver DECISIONES.md).
