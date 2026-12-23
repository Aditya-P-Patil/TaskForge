import { Router } from 'express';

import {
    authenticate
} from '../../middleware/auth.middleware.js';

import {
    validate
} from '../../middleware/validate.middleware.js';

import {
    createProjectSchema,
    updateProjectSchema
} from './project.schema.js';

import {
    createProjectController,
    getProjectsController,
    getProjectController,
    updateProjectController,
    deleteProjectController
} from './project.controller.js';

const router = Router({
    mergeParams: true
});

router.use(authenticate);

router.post(
    '/',
    validate(createProjectSchema),
    createProjectController
);

router.get(
    '/',
    getProjectsController
);

router.get(
    '/:projectId',
    getProjectController
);

router.patch(
    '/:projectId',
    validate(updateProjectSchema),
    updateProjectController
);

router.delete(
    '/:projectId',
    deleteProjectController
);

export default router;