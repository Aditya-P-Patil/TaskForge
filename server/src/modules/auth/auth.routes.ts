import { Router } from 'express';

import {
    registerController,
    loginController,
    refreshController,
    logoutController,
    logoutAllController,
    meController
} from './auth.controller.js';

import {
    registerSchema,
    loginSchema
} from './auth.schema.js';

import { validate } from '../../middleware/validate.middleware.js';
import { authLimiter } from '../../middleware/rateLimit.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { verifyOrigin } from '../../middleware/origin.middleware.js';

const router = Router();

router.post(
    '/register',
    authLimiter,
    validate(registerSchema),
    registerController
);

router.post(
    '/login',
    authLimiter,
    verifyOrigin,
    validate(loginSchema),
    loginController
);

router.post(
    '/refresh',
    verifyOrigin,
    refreshController
);

router.post(
    '/logout',
    verifyOrigin,
    logoutController
);

router.post(
    '/logout-all',
    verifyOrigin,
    authenticate,
    logoutAllController
);

router.get(
    '/me',
    authenticate,
    meController
);

export default router;