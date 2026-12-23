import { Router } from 'express';

import {
    getMyTasksController
} from './task.controller.js';

import {
    authenticate
} from '../../middleware/auth.middleware.js';


const router = Router();


router.use(authenticate);


router.get(
    '/my',
    getMyTasksController
);


export default router;