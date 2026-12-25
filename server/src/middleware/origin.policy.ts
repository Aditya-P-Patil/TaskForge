import type {
    RequestHandler
} from 'express';

import {
    AppError
} from '../utils/AppError.js';


const SAFE_METHODS = new Set([
    'GET',
    'HEAD',
    'OPTIONS'
]);


export const createOriginVerifier = (
    clientUrl: string
): RequestHandler => {

    const allowedOrigin =
        new URL(clientUrl).origin;


    return (req, _res, next) => {

        if (SAFE_METHODS.has(req.method)) {

            next();
            return;
        }


        const origin = req.get('origin');


        if (origin !== allowedOrigin) {

            next(
                new AppError(
                    'Request origin is not allowed',
                    403,
                    'INVALID_ORIGIN'
                )
            );

            return;
        }


        next();
    };
};