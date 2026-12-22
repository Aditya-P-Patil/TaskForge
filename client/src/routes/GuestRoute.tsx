import {
    Navigate,
    Outlet
} from 'react-router-dom';

import { useAppSelector } from '../hooks/useRedux';

import {
    getPostLoginPath
} from '../utils/invitationToken';

export default function GuestRoute() {

    const accessToken = useAppSelector(
        state => state.auth.accessToken
    );

    if (accessToken) {
        return (
            <Navigate
                to={getPostLoginPath()}
                replace
            />
        );
    }

    return <Outlet />;
}