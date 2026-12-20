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