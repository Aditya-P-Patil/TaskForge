
import { useEffect, useRef, useState } from 'react';

import {
    Link,
    useLocation,
    useNavigate
} from 'react-router-dom';

import {
    MailPlus,
    UserPlus,
    CircleCheck,
    CircleAlert,
    ArrowRight
} from 'lucide-react';

import toast from 'react-hot-toast';

import Logo from '../../components/ui/Logo';
import Button from '../../components/ui/Button';

import {
    useAppDispatch,
    useAppSelector
} from '../../hooks/useRedux';

import {
    acceptInvitation
} from '../../services/invitation.service';

import {
    getWorkspaceById
} from '../../services/workspace.service';

import {
    logout
} from '../../services/auth.service';

import {
    clearCredentials
} from '../../features/auth/authSlice';

import {
    addWorkspace
} from '../../features/workspaces/workspaceSlice';

import {
    getInvitationTokenFromHash,
    isValidInvitationToken,
    saveInvitationToken,
    getPendingInvitationToken,
    clearInvitationToken
} from '../../utils/invitationToken';

import {
    saveActiveWorkspace
} from '../../utils/workspaceStorage';

import {
    getApiErrorMessage
} from '../../utils/apiError';

interface JoinedWorkspace {
    id: string;
    userId: string;
}

export default function InvitePage() {

    const { hash } = useLocation();

    return <InvitationContent key={hash || 'invite'} />;
}

function InvitationContent() {

    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const user = useAppSelector(
        state => state.auth.user
    );

    const [token, setToken] = useState<string | null>(() => {

        if (location.hash) {

            const incomingToken =
                getInvitationTokenFromHash(location.hash);

            return incomingToken &&
                isValidInvitationToken(incomingToken)
                ? incomingToken
                : null;
        }

        return getPendingInvitationToken();
    });

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState('');

    const [joined, setJoined] =
        useState<JoinedWorkspace | null>(null);

    const [workspaceName, setWorkspaceName] =
        useState('');

    const busy = useRef(false);

    useEffect(() => {

        if (!location.hash) return;

        const incomingToken =
            getInvitationTokenFromHash(location.hash);

        if (
            incomingToken &&
            isValidInvitationToken(incomingToken)
        ) {
            saveInvitationToken(incomingToken);
        } else {
            clearInvitationToken();
        }

        window.history.replaceState(
            window.history.state,
            '',
            '/invite'
        );

    }, [location.hash]);

    const handleAccept = async () => {

        if (!token || !user || busy.current)
            return;

        busy.current = true;
        setLoading(true);
        setError('');

        try {

            const response =
                await acceptInvitation({ token });

            const workspaceId =
                response.data.membership.workspaceId;

            setJoined({
                id: workspaceId,
                userId: user.id
            });

            clearInvitationToken();
            setToken(null);

            toast.success(
                'Invitation accepted successfully'
            );

        } catch (error) {

            setError(
                getApiErrorMessage(error)
            );

        } finally {

            busy.current = false;
            setLoading(false);
        }
    };

    const handleOpenWorkspace = async () => {

        if (
            !joined ||
            !user ||
            joined.userId !== user.id ||
            busy.current
        ) return;

        busy.current = true;
        setLoading(true);
        setError('');

        try {

            const response =
                await getWorkspaceById(joined.id);

            const workspace =
                response.data.workspace;

            dispatch(addWorkspace({
                userId: user.id,
                workspace
            }));

            saveActiveWorkspace(
                user.id,
                workspace.id
            );

            setWorkspaceName(workspace.name);

            navigate(
                `/workspaces/${workspace.id}`,
                { replace: true }
            );

        } catch (error) {

            setError(
                'Workspace joined successfully, but ' +
                'loading it failed. Please try again. ' +
                getApiErrorMessage(error)
            );

        } finally {

            busy.current = false;
            setLoading(false);
        }
    };

    const handleSwitchAccount = async () => {

        if (busy.current) return;

        busy.current = true;
        setLoading(true);
        setError('');

        try {

            await logout();

            dispatch(clearCredentials());

            navigate('/login', {
                replace: true
            });

        } catch (error) {

            setError(
                getApiErrorMessage(error)
            );

        } finally {

            busy.current = false;
            setLoading(false);
        }
    };

    const handleCancel = () => {

        clearInvitationToken();

        navigate(
            user ? '/dashboard' : '/login',
            { replace: true }
        );
    };

    return (
        <div className="flex min-h-screen
                        flex-col items-center
                        justify-center bg-slate-950
                        px-4 py-10 text-slate-100">

            <div className="mb-8">
                <Logo />
            </div>

            <div className="w-full max-w-md
                            rounded-2xl border
                            border-slate-800
                            bg-slate-900 p-8
                            shadow-xl">

                {joined ? (

                    <div className="text-center">

                        <div className="mx-auto mb-5
                                        flex h-16 w-16
                                        items-center
                                        justify-center
                                        rounded-full
                                        bg-emerald-500/10
                                        text-emerald-400">

                            <CircleCheck size={34} />

                        </div>

                        <h1 className="text-2xl
                                       font-bold">
                            Invitation accepted!
                        </h1>

                        <p className="mt-3
                                      text-slate-400">
                            You have successfully joined
                            the workspace.
                        </p>

                        {workspaceName && (
                            <p className="mt-3
                                          font-semibold
                                          text-indigo-400">
                                {workspaceName}
                            </p>
                        )}

                        <Button
                            loading={loading}
                            onClick={handleOpenWorkspace}
                            className="mt-6 w-full"
                        >
                            Go to workspace
                            <ArrowRight size={18} />
                        </Button>

                    </div>

                ) : !token ? (

                    <div className="text-center">

                        <div className="mx-auto mb-5
                                        flex h-16 w-16
                                        items-center
                                        justify-center
                                        rounded-full
                                        bg-red-500/10
                                        text-red-400">

                            <CircleAlert size={34} />

                        </div>

                        <h1 className="text-2xl
                                       font-bold">
                            Invalid invitation
                        </h1>

                        <p className="mt-3
                                      text-slate-400">
                            This invitation link is
                            missing or invalid.
                            Please request a new link.
                        </p>

                        <Button
                            variant="secondary"
                            onClick={handleCancel}
                            className="mt-6 w-full"
                        >
                            {user
                                ? 'Back to dashboard'
                                : 'Back to login'}
                        </Button>

                    </div>

                ) : (

                    <>

                        <div className="mx-auto mb-5
                                        flex h-16 w-16
                                        items-center
                                        justify-center
                                        rounded-2xl
                                        bg-indigo-500/10
                                        text-indigo-400">

                            <MailPlus size={32} />

                        </div>

                        <h1 className="text-center
                                       text-2xl font-bold">
                            You're invited!
                        </h1>

                        <p className="mt-3 text-center
                                      text-sm
                                      text-slate-400">

                            You've been invited to join
                            a workspace on TaskForge.

                        </p>

                        {user ? (

                            <>

                                <div className="mt-6
                                                rounded-lg
                                                border
                                                border-slate-800
                                                bg-slate-950
                                                p-4">

                                    <p className="text-xs
                                                  text-slate-400">
                                        Accepting invitation as
                                    </p>

                                    <p className="mt-1
                                                  break-all
                                                  font-medium">
                                        {user.email}
                                    </p>

                                </div>

                                <Button
                                    loading={loading}
                                    onClick={handleAccept}
                                    className="mt-5 w-full"
                                >
                                    <UserPlus size={18} />
                                    Accept invitation
                                </Button>

                                <p className="mt-5
                                              text-center
                                              text-sm
                                              text-slate-400">

                                    Using the wrong account?

                                </p>

                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={
                                        handleSwitchAccount
                                    }
                                    className="mt-2 w-full
                                               cursor-pointer
                                               text-sm
                                               font-medium
                                               text-indigo-400
                                               hover:text-indigo-300
                                               disabled:opacity-50"
                                >
                                    Switch account
                                </button>

                            </>

                        ) : (

                            <div className="mt-6
                                            space-y-3">

                                <p className="mb-4
                                              text-center
                                              text-sm
                                              text-slate-400">

                                    Sign in using the email
                                    address that received
                                    this invitation.

                                </p>

                                <Link
                                    to="/login"
                                    className="flex
                                               justify-center
                                               rounded-lg
                                               bg-indigo-600
                                               px-4 py-3
                                               font-medium
                                               hover:bg-indigo-500"
                                >
                                    Sign in
                                </Link>

                                <Link
                                    to="/register"
                                    className="flex
                                               justify-center
                                               rounded-lg
                                               bg-slate-800
                                               px-4 py-3
                                               font-medium
                                               hover:bg-slate-700"
                                >
                                    Create account
                                </Link>

                            </div>

                        )}

                        <div className="mt-6
                                        border-t
                                        border-slate-800
                                        pt-4">

                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleCancel}
                                className="w-full
                                           cursor-pointer
                                           text-center
                                           text-sm
                                           text-slate-500
                                           hover:text-slate-300"
                            >
                                Cancel invitation
                            </button>

                        </div>

                    </>

                )}

                {error && (

                    <div
                        role="alert"
                        className="mt-5 rounded-lg
                                   border border-red-500/20
                                   bg-red-500/10 p-3
                                   text-sm text-red-400"
                    >
                        {error}
                    </div>

                )}

            </div>

        </div>
    );
}
