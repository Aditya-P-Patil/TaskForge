import type {
    RequestHandler
} from 'express';

import { AppError } from '../utils/AppError.js';


export const notFound: RequestHandler = (
    _req,
    _res,
    next
) => {

    next(

        new AppError(
            'Route not found',
            404,
            'ROUTE_NOT_FOUND'
        )
    );
};