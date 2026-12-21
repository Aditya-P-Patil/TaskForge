import {
    Navigate,
    Outlet,
    useLocation
} from 'react-router-dom';

import { useAppSelector } from '../hooks/useRedux';

export default function ProtectedRoute() {

    const accessToken = useAppSelector(
        state => state.auth.accessToken
    );

    const location = useLocation();

    if (!accessToken) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    return <Outlet />;
}