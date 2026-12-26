# TaskForge

A real-time collaborative project management platform
designed for teams to manage projects, organize tasks
and collaborate efficiently.

## Project Status

Currently under active development.

## Planned Features

- User authentication and authorization
- Workspace and team management
- Role-based access control
- Project and task management
- Drag-and-drop Kanban boards
- Real-time task synchronization
- Team chat
- Notifications and deadline reminders
- File sharing
- Activity logs and analytics

## Current Tech Stack

- React
- TypeScript
- Tailwind CSS
- Axios
- Node.js
- Express.js

## Local Development

Install dependencies:

```bash
npm install
npm install --prefix client
npm install --prefix server
```

Copy the `.env.example` files in client and server
to `.env` files in their respective directories.

Start the application:

```bash
npm run dev
```

Frontend: http://localhost:5173

Backend: http://localhost:5000

## Architecture

See [Architecture Documentation](docs/architecture.md).

## Database Setup

TaskForge uses PostgreSQL with Prisma ORM.

1. Create a PostgreSQL database.
2. Configure DATABASE_URL in server/.env.
3. Navigate to the server directory.
4. Apply migrations using npm run db:deploy.
5. Generate Prisma Client using npm run db:generate.

## Database Management

- npm run db:migrate - Development migrations
- npm run db:deploy - Apply existing migrations
- npm run db:studio - Open Prisma Studio
- npm run db:generate - Generate Prisma Client

## Authentication

TaskForge implements a full-stack authentication system
using JWT access tokens and rotating refresh tokens.

### Implemented Features

- User registration and login
- bcrypt password hashing
- Short-lived JWT access tokens
- HTTP-only refresh token cookies
- SHA-256 refresh token hashing
- Transaction-based refresh token rotation
- Logout and refresh session revocation
- Logout from all devices API
- Protected backend endpoints
- Zod request and form validation
- Redux Toolkit authentication state
- Axios request and response interceptors
- Single-flight token refresh coordination
- Session restoration after browser reload
- Protected and guest-only frontend routes
- Responsive authentication pages
- Reusable dashboard layout

### Security

Access tokens are stored in frontend memory.
Refresh tokens are stored in HTTP-only cookies,
and only their hashes are persisted in PostgreSQL.

Additional production security hardening and automated
testing are planned for later development phases.


## Workspace Management

TaskForge supports multi-tenant workspaces that allow
users to organize teams and collaborate independently.

### Features

- Create, view, update and delete workspaces.
- Create and join multiple workspaces.
- Automatic owner membership during workspace creation.
- Workspace switching with persistent selection.
- Workspace-specific roles and permissions.
- Team member listing, searching and removal.
- Secure invitation generation and acceptance.
- Invitation expiration and revocation.
- Invitation history and status tracking.
- Role-aware frontend navigation and controls.
- Workspace-level data isolation.

### Workspace Roles

| Role | Responsibility |
|------|----------------|
| OWNER | Full workspace control |
| ADMIN | Workspace and member administration |
| MANAGER | Project and team coordination |
| MEMBER | Workspace participation |

### Invitation Security

- Cryptographically generated invitation tokens.
- Hashed invitation tokens stored in PostgreSQL.
- Email-bound invitation acceptance.
- Single-use invitations with expiration.
- Invitation revocation support.
- Temporary invitation preservation during authentication.

### Engineering Concepts

- Multi-tenant architecture
- Role-based authorization
- Database transactions
- Relational database modelling
- Repository-service-controller architecture
- Redux state synchronization
- Secure token lifecycle management
- REST API design
- Request validation and error handling

## Role-Based Access Control (RBAC)

TaskForge implements workspace-level role-based access control
with centralized permission policies on both the frontend and backend.

### Workspace Roles

- **OWNER:** Full workspace control, including deletion and role management.
- **ADMIN:** Manage workspace settings, invitations, managers and members.
- **MANAGER:** Intended to manage projects, tasks and team assignments.
- **MEMBER:** Participate in workspace activities and collaborate on tasks.

### Implemented Features

- Centralized permission definitions
- Workspace-specific role authorization
- Member promotion and demotion
- Role-aware frontend controls
- Protection against privilege escalation
- Protection against self-role modification
- Owner role protection
- Database-backed permission verification
- Transaction-based role modification
- Immediate backend enforcement of updated permissions

### Security

All sensitive operations are authorized on the backend.
Frontend permission checks improve user experience but are
not treated as a security boundary.

Workspace transactions and PostgreSQL row-level locking
are used to coordinate sensitive membership operations.

Permissions for upcoming project, task and collaboration
modules have been defined and will be enforced as those
modules are implemented.

## Project Management

TaskForge supports workspace-scoped project management
with role-based access control.

### Features

- Create, view, update and delete projects.
- Dedicated project details pages.
- Project descriptions and customizable colors.
- Start dates and due dates.
- Project status management.
- Archive and restore projects.
- Server-side search, filtering, sorting and pagination.
- Dynamic workspace project counts.
- Role-based project management controls.
- Direct project URLs and protected navigation.

### Project Statuses

- PLANNING
- ACTIVE
- ON_HOLD
- COMPLETED
- ARCHIVED

Archived projects can be restored to PLANNING.

### Project Permissions

| Action | Owner | Admin | Manager | Member |
|--------|-------|-------|---------|--------|
| View projects | Yes | Yes | Yes | Yes |
| Create projects | Yes | Yes | Yes | No |
| Edit projects | Yes | Yes | Yes | No |
| Archive projects | Yes | Yes | Yes | No |
| Restore projects | Yes | Yes | Yes | No |
| Delete projects | Yes | Yes | No | No |

### Project API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/workspaces/:id/projects | Create project |
| GET | /api/workspaces/:id/projects | List projects |
| GET | /api/workspaces/:id/projects/:projectId | Get project |
| PATCH | /api/workspaces/:id/projects/:projectId | Update project |
| DELETE | /api/workspaces/:id/projects/:projectId | Delete project |

### Engineering Highlights

- Workspace-level multi-tenant isolation.
- Centralized permission enforcement.
- Transaction-based authorization checks.
- PostgreSQL indexes for project queries.
- Zod request and query validation.
- Server-side pagination and sorting.
- Debounced project search.
- Reusable project management components.
- URL-based workspace navigation.
- Protection against cross-workspace resource access.

## Task Management

### Features

- Create, update and delete project tasks.
- Assign and unassign tasks to workspace members.
- Manage task status, priority and due dates.
- Role-based access control for task operations.
- Search, filter, sort and paginate tasks.
- Personal My Tasks dashboard.
- Dedicated task details page.
- Project completion tracking and task statistics.
- Overdue and unassigned task monitoring.
- Workspace-wide task counts.
- Transaction-based authorization and data consistency.

## Security and Production Hardening

TaskForge implements layered application security,
distributed rate limiting, structured logging,
transactional refresh token rotation, health monitoring
and graceful shutdown.

### Project Verification

Run the complete project verification workflow:

```bash
npm run verify
```

### Production Build

```bash
npm run build
```

### Backend Execution

```bash
npm start --prefix server
```

### Background Worker Execution

```bash
npm run jobs:start --prefix server
```

### Security Documentation

See [Security and Production Hardening](docs/security-hardening.md)
for detailed security controls, operational behavior and
deployment requirements.

## Docker and Containerized Infrastructure

TaskForge supports a complete Docker-based environment
containing six services:

- React frontend served through Nginx
- Express REST API and Socket.IO
- BullMQ background worker
- PostgreSQL
- Redis
- Prisma migration service

### Infrastructure Highlights

- Multi-stage Docker image builds
- Internal network isolation
- Persistent database and Redis volumes
- Nginx reverse proxy
- WebSocket support
- Restricted trusted proxy configuration
- Non-root application containers
- Read-only application filesystems
- Container health monitoring
- Graceful shutdown
- Docker log rotation

See the [Docker Infrastructure Guide](docs/docker.md)
for setup instructions and operational commands.

### Automated Verification

```bash
npm run verify
npm run verify:docker
```

The first command verifies the application source code.

The second command tests the running Docker infrastructure,
including HTTP APIs, WebSocket transport, readiness checks
and background job processing.

## Continuous Integration

TaskForge uses GitHub Actions to automate:

- Frontend linting
- Backend automated testing
- TypeScript compilation
- Application builds
- Dependency security audits
- Docker image builds
- Database migrations
- Container integration testing
- Automated infrastructure cleanup

The CI pipeline runs in an isolated Linux environment
using temporary credentials and disposable infrastructure.

## Deployment Status

The application currently supports native local
development and containerized local integration testing.

Public production deployment is planned separately,
including HTTPS and production infrastructure configuration.