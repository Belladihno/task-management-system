# Task Management System

A RESTful task management API built with [NestJS](https://nestjs.com), [TypeORM](https://typeorm.io) and PostgreSQL. It exposes a complete CRUD surface for tasks with validated inputs, typed entities, and consistent HTTP semantics.

## Features

- Task CRUD: create, list (with optional status filter), read, update, delete
- Partial updates via `PATCH`
- Strong request validation with `class-validator` + a global `ValidationPipe`
- UUID v7 identifiers generated at insert time
- PostgreSQL persistence via TypeORM with automatic entity loading
- Environment-based configuration via `@nestjs/config`
- Consistent REST conventions and meaningful HTTP status codes

## Tech stack

| Layer      | Technology                              |
| ---------- | --------------------------------------- |
| Runtime    | Node.js, TypeScript                      |
| Framework  | NestJS 11                               |
| ORM        | TypeORM + PostgreSQL                    |
| Validation | class-validator, class-transformer |
| Package mgmt | pnpm                               |

## Why this stack

- **NestJS** — enforces a modular, dependency-injected architecture out of the box, which keeps the codebase organized as it grows. Its decorator-based routing maps cleanly to REST principles, and it ships production-ready building blocks (pipes, guards, exception filters) that this project relies on for validation and error handling.
- **TypeORM** — the official and best-integrated ORM for Nest. Entities are declared as plain TypeScript classes with decorators, so the database schema stays in sync with the domain model and is easy to review without writing raw SQL.
- **PostgreSQL** — chosen for strong type safety (native `enum`, `uuid`, `timestamp`), reliability, and the fact that it matches TypeORM's default expectations. The `uuid` type backs the UUID v7 identifiers without extra application logic.
- **class-validator / class-transformer** — validation rules are declared declaratively on the DTO classes themselves, keeping request contracts readable and colocated with the types. They integrate directly with NestJS's `ValidationPipe` to enforce whitelisting, coercion, and strict payloads.
- **TypeScript** — compile-time type safety across routes, DTOs, entities, and services catches contract mismatches early and makes refactoring safe.
- **pnpm** — faster, disk-efficient installs with strict dependency isolation, which keeps a small project like this lightweight and the lockfile (`pnpm-lock.yaml`) stable for reproducible builds.

## Getting started

### Prerequisites

- Node.js 20+
- pnpm (`npm i -g pnpm`)
- PostgreSQL (local or remote)

### Installation

```bash
$ pnpm install
```

### Environment variables

Create a `.env` file in the project root (already git-ignored):

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=taskdb
```

| Variable       | Description                | Default  |
| -------------- | -------------------------- | -------- |
| `PORT`         | HTTP server port           | `3000`   |
| `DB_HOST`      | PostgreSQL host            | —        |
| `DB_PORT`      | PostgreSQL port            | `5432`   |
| `DB_USERNAME`  | Database user              | —        |
| `DB_PASSWORD`  | Database password          | —        |
| `DB_NAME`      | Database name              | —        |

### Running the app

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

> Note: `synchronize: true` is enabled in `AppModule` so the schema is created automatically. It is intended for development only, must be disabled in production.

## Code organization

```
src/
├── main.ts                       # Bootstrap, global ValidationPipe
├── app.module.ts                 # Root module: Config + TypeORM + feature modules
├── app.controller.ts             # Health/root endpoint (GET /)
├── app.service.ts
└── tasks/                        # Feature module — tasks
    ├── tasks.module.ts           # Wires controller + service + TypeORM repo
    ├── tasks.controller.ts       # HTTP routing layer
    ├── tasks.service.ts          # Business logic / data access
    ├── dto/
    │   ├── create-task.dto.ts    # Payload for POST /tasks
    │   ├── update-task.dto.ts    # Partial type for PATCH /tasks/:id
    │   └── query-task.dto.ts     # Query params for GET /tasks
    ├── entities/
    │   └── task.entity.ts        # TypeORM entity mapped to the `tasks` table
    └── enum/
        └── task-status.enum.ts   # TaskStatus enum
```

Layers follow NestJS conventions:

- **Modules** group a feature's controller, service and entity.
- **Controllers** own routing, pipes, and HTTP concerns only.
- **Services** contain business logic and repository access; never render HTTP responses directly.
- **DTOs** define the shape and validation rules for requests.
- **Entities** describe the database schema.

## API design & REST principles

The API is resource-oriented: a single `Task` resource exposed under `/tasks`, with each action mapped to the standard HTTP verb:

| Action | Verb   | Route        | Purpose                              |
| ------ | ------ | ------------ | ------------------------------------ |
| Create | `POST`   | `/tasks`     | Create a task                        |
| List   | `GET`    | `/tasks`     | List tasks (filter by `status`)      |
| Read   | `GET`    | `/tasks/:id` | Fetch a single task                  |
| Update | `PATCH`  | `/tasks/:id` | Partially update a task              |
| Delete | `DELETE` | `/tasks/:id` | Delete a task                        |

REST conventions applied:

- **Nouns, not verbs** — routes describe resources, never actions (`/tasks/delete` is avoided).
- **HTTP methods carry semantics** — `POST` creates, `GET` reads, `PATCH` updates, `DELETE` removes.
- **`PATCH` for partial updates** — `UpdateTaskDto` extends `CreateTaskDto` with all fields optional, so clients send only what changed.
- **Stateless server** — no client state stored; each request carries all needed data.
- **Identifiers in the URL** — resources are addressed by their UUID.
- **Filtering via query params** — `GET /tasks?status=pending`.
- **Consistent response shapes** — collections return arrays, single resources return the entity, deletions return an empty body.

## API reference

### `POST /tasks` — Create a task

Body (all strings are `UTF-8`):

```json
{
  "title": "Write API docs",
  "description": "Document endpoints and conventions",
  "status": "in-progress",
  "dueDate": "2026-08-20T12:00:00.000Z"
}
```

- `title` — required, string, non-empty
- `description` — optional, string
- `status` — optional, one of `pending | in-progress | completed` (defaults to `pending`)
- `dueDate` — optional, ISO-8601 date string

**Success:** `201 Created`, returns the created entity:

```json
{
  "id": "0195f07b-1d18-7f00-8000-8b2b3a4c5d6e",
  "title": "Write API docs",
  "description": "Document endpoints and conventions",
  "status": "in-progress",
  "dueDate": "2026-08-20T12:00:00.000Z",
  "createdAt": "2026-08-14T09:30:00.000Z"
}
```

### `GET /tasks` — List tasks

Optional query parameter:

| Param    | Type   | Values                            |
| -------- | ------ | --------------------------------- |
| `status` | string | `pending`, `in-progress`, `completed` |

**Success:** `200 OK`, returns an array of tasks (empty `[]` if none match).

### `GET /tasks/:id` — Get a task

**Success:** `200 OK`, returns the task entity.

**Errors:** `400 Bad Request` if `id` is not a valid UUID; `404 Not Found` if no task matches.

### `PATCH /tasks/:id` — Update a task

Body is the same as `POST /tasks` but every field is optional; send only the fields to change.

**Success:** `200 OK`, returns the updated entity.

**Errors:** `400 Bad Request` (invalid UUID or invalid body); `404 Not Found`.

### `DELETE /tasks/:id` — Delete a task

**Success:** `204 No Content`, empty body.

**Errors:** `400 Bad Request` (invalid UUID); `404 Not Found`.

### `GET /` — Health check

**Success:** `200 OK`, returns `Hello World!`.

## HTTP status codes

| Status | Meaning                          | When used                                                        |
| ------ | -------------------------------- | ---------------------------------------------------------------- |
| `200`  | OK                               | Successful `GET`/`PATCH` responses                               |
| `201`  | Created                          | Successful `POST` — resource created                             |
| `204`  | No Content                       | Successful `DELETE` — empty body                                 |
| `400`  | Bad Request                      | Invalid UUID in path, malformed body, unknown/unallowed properties |
| `404`  | Not Found                        | `PATCH`/`DELETE`/`GET` on a non-existent task                    |

## Database structure

Single table `tasks`, created and managed by TypeORM:

| Column        | Type        | Constraints                          | Notes                                |
| ------------- | ----------- | ------------------------------------ | ------------------------------------ |
| `id`          | UUID        | Primary key                          | UUID v7, generated on insert         |
| `title`       | varchar     | NOT NULL                             | Postgres `character varying`, unbounded (`@Column()` with no length) |
| `description` | varchar    | NULL                                 | Postgres `character varying`, unbounded (`@Column({ nullable: true })` with no length) |
| `status`      | enum        | NOT NULL, default `pending`          | `pending` / `in-progress` / `completed` |
| `dueDate`     | timestamp   | NULL                                 |                                      |
| `createdAt`   | timestamp   | NOT NULL, default now                | Set by `@CreateDateColumn`           |

Enum values are defined in `src/tasks/enum/task-status.enum.ts`:

```ts
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
}
```

## Input validation

All inbound payloads are validated by a global `ValidationPipe` registered in `src/main.ts`:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

This guarantees:

- **Type coercion** — `transform: true` converts query/body payloads into the DTO classes (`QueryTaskDto`, `CreateTaskDto`, `UpdateTaskDto`).
- **Property stripping** — `whitelist: true` removes any property without a validation decorator.
- **Strict payloads** — `forbidNonWhitelisted: true` rejects unknown properties with `400 Bad Request` instead of silently ignoring them.

Field-level rules come from `class-validator` decorators in the DTOs:

| DTO              | Field         | Rules                                        |
| ---------------- | ------------- | -------------------------------------------- |
| `CreateTaskDto`  | `title`       | `@IsString`, `@IsNotEmpty` (required)        |
| `CreateTaskDto`  | `description` | `@IsString`, `@IsOptional`                   |
| `CreateTaskDto`  | `status`      | `@IsEnum(TaskStatus)`, `@IsOptional`         |
| `CreateTaskDto`  | `dueDate`     | `@IsDateString`, `@IsOptional`               |
| `UpdateTaskDto`  | any of above  | Same rules, all optional (`PartialType`)     |
| `QueryTaskDto`   | `status`      | `@IsEnum(TaskStatus)`, `@IsOptional`         |

Path parameters are validated with `ParseUUIDPipe` — a non-UUID `:id` is rejected with `400 Bad Request`.

## Error handling

- **Domain errors** are raised in the service layer via NestJS exceptions (`NotFoundException`) and converted to proper HTTP responses by Nest's built-in exception layer.
- **Not-found semantics** are enforced in `TasksService.findOne` and `TasksService.remove` (`result.affected === 0`), so `GET`/`PATCH`/`DELETE` on a missing task consistently return `404`.
- **Validation failures** return `400 Bad Request` with a machine-readable message array produced by `class-validator`.


## Scripts

| Script          | Description                            |
| --------------- | -------------------------------------- |
| `pnpm build`    | Compile the project to `dist/`         |
| `pnpm start`    | Run the compiled app                   |
| `pnpm start:dev`| Run with watch mode                    |
| `pnpm lint`     | Lint and fix `src`/`test`              |
| `pnpm format`   | Format sources with Prettier           |



