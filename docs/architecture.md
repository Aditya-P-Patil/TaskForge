# TaskForge Architecture

## Architecture Style

TaskForge follows a modular monolithic architecture
with a layered backend design.

## Frontend

- React
- TypeScript
- Tailwind CSS
- Axios
- Redux Toolkit (planned)
- React Router (planned)
- dnd-kit (planned)

## Backend

- Node.js
- Express.js
- TypeScript
- PostgreSQL (planned)
- Prisma ORM (planned)
- Redis (planned)
- Socket.IO (planned)
- BullMQ (planned)

## Backend Layers

Routes -> Controllers -> Services -> Repositories -> Database

## Design Goals

- Separation of concerns
- Maintainability
- Scalability
- Testability
- Security
- Real-time collaboration


## Workspace Architecture

A workspace represents an independent collaboration
environment within TaskForge.

Users may belong to multiple workspaces, and each
membership defines the user's role in that workspace.

### Database Relationships

- User to Workspace: One-to-Many (ownership)
- User to WorkspaceMember: One-to-Many
- Workspace to WorkspaceMember: One-to-Many
- Workspace to Invitation: One-to-Many

WorkspaceMember resolves the many-to-many relationship
between users and workspaces.

### Authorization Flow

1. Authenticate the user's access token.
2. Identify the requested workspace.
3. Verify workspace membership.
4. Verify the user's workspace role.
5. Validate operation-specific business rules.
6. Execute the requested database operation.
7. Return the response.

### Invitation Lifecycle

PENDING -> ACCEPTED
PENDING -> REVOKED
PENDING -> EXPIRED

Invitation acceptance requires an authenticated user
whose email matches the invitation recipient.

### Frontend Workspace State

Redux Toolkit manages workspace data and active workspace
selection. Workspace selection is persisted per user.

The frontend uses role-aware controls, while the backend
remains responsible for enforcing authorization.

## Role-Based Access Control Architecture

TaskForge uses workspace-scoped RBAC. A user can have
different roles in different workspaces.

Roles are stored in the WorkspaceMember table rather
than directly in the User model or access token.

### Backend Authorization

- workspace.permissions.ts defines the permission policy.
- workspace.authorization.ts provides reusable authorization functions.
- Service functions enforce membership and permission checks.
- Repository functions perform workspace-scoped database operations.

### Authorization Flow

1. Authenticate the incoming request.
2. Start a workspace transaction for sensitive operations.
3. Verify the user's workspace membership.
4. Retrieve the user's current role.
5. Validate the required permission.
6. Apply role hierarchy and business rules.
7. Execute the database operation.
8. Return the response.

### Member Role Modification

PATCH /api/workspaces/:id/members/:userId/role

Role modification validates both the target's current role
and the proposed new role.

Administrators cannot manage other administrators or
grant administrator privileges.

The owner role cannot be assigned or modified through
the member role modification endpoint.

### Frontend Authorization

The workspacePermissions.ts utility mirrors backend
permission policies to conditionally display UI actions.

The backend remains the authoritative security boundary.

Role changes are reflected when workspace data is refreshed.
Real-time permission synchronization will be implemented
during the Socket.IO integration phase.

## Project Management Architecture

The Project module manages projects belonging to individual
workspaces. Every project is associated with a workspace
and its creator.

### Database Relationships

- Workspace to Project: One-to-Many.
- User to Project: One-to-Many.
- Project to Task: One-to-Many (planned).

Projects inherit access permissions from workspace
memberships rather than maintaining separate memberships.

### Backend Module Structure

server/src/modules/projects/

- project.schema.ts
- project.types.ts
- project.repository.ts
- project.service.ts
- project.controller.ts
- project.routes.ts

### Request Lifecycle

Client
  -> Authentication Middleware
  -> Request Validation
  -> Project Controller
  -> Project Service
  -> Workspace Authorization
  -> Project Repository
  -> Prisma
  -> PostgreSQL

### Authorization and Isolation

Project operations validate workspace membership and
role-based permissions.

Project lookups are scoped using both workspaceId and
projectId to prevent cross-workspace resource access.

Workspace transactions coordinate permission checks
with project mutations.

### Query Optimization

Project listing supports:

- Case-insensitive search.
- Status filtering.
- Database-level sorting.
- Offset-based pagination.
- Indexed workspace and status queries.
- Indexed workspace and date queries.

### Frontend Architecture

The frontend uses reusable project cards, form modals,
delete confirmation modals and status badges.

Project listing requests support debounced search
and cancellation of obsolete requests.

Project details are available through:

/workspaces/:workspaceId/projects/:projectId

Workspace tabs are represented using URL query parameters.

Workspace project counts are retrieved using Prisma
relation counts and refreshed after project mutations.

### Future Improvements

- Task management and assignment.
- Drag-and-drop Kanban boards.
- Real-time project updates using Socket.IO.
- Project activity logs.
- Redis-based caching.
- Automated integration and authorization tests.
- Review workspace lock contention as usage increases.