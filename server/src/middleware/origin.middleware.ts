import { env } from '../config/env.js';

import {
    createOriginVerifier
} from './origin.policy.js';


export const verifyOrigin =
    createOriginVerifier(
        env.CLIENT_URL
    );