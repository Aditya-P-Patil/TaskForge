import { Router } from 'express';

import { authenticate }
    from '../../middleware/auth.middleware.js';

import * as chatController
    from './chat.controller.js';


const router = Router({

    mergeParams: true
});


router.use((req, res, next) => {

    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    next();
});


router.use(authenticate);


router.get(

    '/general',

    chatController.getGeneralChannel
);


router.get(

    '/general/messages',

    chatController.getMessageHistory
);


router.post(

    '/general/messages',

    chatController.sendMessage
);


export default router;