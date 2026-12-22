import { Router } from 'express';

import {
    acceptInvitationController
} from './invitation.controller.js';

import {
    acceptInvitationSchema
} from './invitation.schema.js';

import {
    authenticate
} from '../../middleware/auth.middleware.js';

import {
    validate
} from '../../middleware/validate.middleware.js';

const router = Router();

router.use(authenticate);

router.post(
    '/accept',
    validate(acceptInvitationSchema),
    acceptInvitationController
);

export default router;