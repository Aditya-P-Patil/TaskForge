import type {
    Request,
    RequestHandler
} from 'express';

import { z } from 'zod';

import { AppError }
    from '../../utils/AppError.js';

import * as chatService
    from './chat.service.js';

import {
    sendMessageSchema,
    messageHistoryQuerySchema
} from './chat.schema.js';


const workspaceIdSchema = z.string().uuid();


const getRequestContext = (req: Request) => {

    if (!req.userId) {

        throw new AppError(

            'Authentication required',

            401,

            'UNAUTHORIZED'
        );
    }


    const parsed = workspaceIdSchema.safeParse(
        req.params.workspaceId
    );


    if (!parsed.success) {

        throw new AppError(

            'Invalid workspace ID',

            400,

            'INVALID_WORKSPACE_ID'
        );
    }


    return {

        workspaceId: parsed.data.toLowerCase(),

        userId: req.userId
    };
};


export const getGeneralChannel: RequestHandler = async (

    req,
    res,
    next

) => {

    try {

        const { workspaceId, userId } =
            getRequestContext(req);


        const channel =
            await chatService.getGeneralChannel(

                workspaceId,
                userId
            );


        res.status(200).json({

            success: true,

            data: {
                channel
            }
        });

    } catch (error) {

        next(error);
    }
};


export const sendMessage: RequestHandler = async (

    req,
    res,
    next

) => {

    try {

        const { workspaceId, userId } =
            getRequestContext(req);


        const parsed =
            sendMessageSchema.safeParse(req.body);


        if (!parsed.success) {

            throw new AppError(

                parsed.error.issues[0]?.message ??
                    'Invalid message data',

                400,

                'VALIDATION_ERROR'
            );
        }


        const result =
            await chatService.sendMessage(

                workspaceId,
                userId,
                parsed.data
            );


        res.status(
            result.created ? 201 : 200
        ).json({

            success: true,

            data: result
        });

    } catch (error) {

        next(error);
    }
};


export const getMessageHistory: RequestHandler = async (

    req,
    res,
    next

) => {

    try {

        const { workspaceId, userId } =
            getRequestContext(req);


        const parsed =
            messageHistoryQuerySchema.safeParse(
                req.query
            );


        if (!parsed.success) {

            throw new AppError(

                parsed.error.issues[0]?.message ??
                    'Invalid message history query',

                400,

                'VALIDATION_ERROR'
            );
        }


        const result =
            await chatService.getMessageHistory(

                workspaceId,
                userId,
                parsed.data
            );


        res.status(200).json({

            success: true,

            data: result
        });

    } catch (error) {

        next(error);
    }
};