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
