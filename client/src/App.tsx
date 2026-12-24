import {
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import ProtectedRoute from './routes/ProtectedRoute';
import GuestRoute from './routes/GuestRoute';

import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/DashboardPage';

import WorkspacesPage
    from './pages/workspaces/WorkspacesPage';

import WorkspaceDetailsPage
    from './pages/workspaces/WorkspaceDetailsPage';

import ProjectDetailsPage
    from './pages/projects/ProjectDetailsPage';

import TaskDetailsPage
    from './pages/tasks/TaskDetailsPage';

import MyTasksPage
    from './pages/tasks/MyTasksPage';

import InvitePage
    from './pages/invitations/InvitePage';

import {
    useSocketConnection
} from './hooks/useSocketConnection';

import {
    useRealtimeRoom
} from './hooks/useRealtimeRoom';

function App() {

    useSocketConnection();

    const workspaceAccessRevision =
        useRealtimeRoom();

    return (
        <Routes>

            <Route
                path="/"
                element={<Navigate to="/dashboard" replace />}
            />

            <Route
                path="/invite"
                element={<InvitePage />}
            />

            <Route element={<GuestRoute />}>

                <Route element={<AuthLayout />}>

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/register"
                        element={<RegisterPage />}
                    />

                </Route>

            </Route>

            <Route element={<ProtectedRoute />}>

                <Route
                    element={
                        <DashboardLayout
                            workspaceAccessRevision={
                                workspaceAccessRevision
                            }
                        />
                    }
                >

                    <Route
                        path="/dashboard"
                        element={<DashboardPage />}
                    />

                    <Route
                        path="/my-tasks"
                        element={<MyTasksPage />}
                    />

                    <Route
                        path="/workspaces"
                        element={<WorkspacesPage />}
                    />

                    <Route
                        path="/workspaces/:workspaceId"
                        element={<WorkspaceDetailsPage />}
                    />

                    <Route
                        path="/workspaces/:workspaceId/projects/:projectId"
                        element={<ProjectDetailsPage />}
                    />

                    <Route
                        path="/workspaces/:workspaceId/projects/:projectId/tasks/:taskId"
                        element={<TaskDetailsPage />}
                    />

                </Route>

            </Route>

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

        </Routes>
    );
}

export default App;