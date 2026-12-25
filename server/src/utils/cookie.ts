import { env } from '../config/env.js';

import {
    createRefreshCookieHelpers
} from './cookie.policy.js';

export {
    REFRESH_COOKIE_NAME
} from './cookie.policy.js';

export const {
    setRefreshTokenCookie,
    clearRefreshTokenCookie
} = createRefreshCookieHelpers(
    env.NODE_ENV === 'production',

    env.REFRESH_TOKEN_EXPIRES_IN
);