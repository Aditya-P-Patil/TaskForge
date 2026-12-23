import { Router } from 'express';

import {
    createTaskController,
    getProjectTasksController,
    getTaskController,
    updateTaskController,
    deleteTaskController,
    assignTaskController,
    updateTaskStatusController,
    getTaskStatsController
} from './task.controller.js';

import {
    createTaskSchema,
    updateTaskSchema,
    assignTaskSchema,
    updateTaskStatusSchema
} from './task.schema.js';

import {
    authenticate
} from '../../middleware/auth.middleware.js';

import {
    validate
} from '../../middleware/validate.middleware.js';


const router = Router({
    mergeParams: true
});


router.use(authenticate);


router.post(
    '/',
    validate(createTaskSchema),
    createTaskController
);


router.get(
    '/',
    getProjectTasksController
);


router.get(
    '/stats',
    getTaskStatsController
);


router.get(
    '/:taskId',
    getTaskController
);


router.patch(
    '/:taskId',
    validate(updateTaskSchema),
    updateTaskController
);


router.patch(
    '/:taskId/status',
    validate(updateTaskStatusSchema),
    updateTaskStatusController
);


router.patch(
    '/:taskId/assignee',
    validate(assignTaskSchema),
    assignTaskController
);


router.delete(
    '/:taskId',
    deleteTaskController
);


export default router;