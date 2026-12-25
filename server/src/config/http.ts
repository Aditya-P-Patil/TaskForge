import type { Express } from 'express';


export const configureTrustProxy = (
    app: Express,
    trustedProxyIp?: string
): void => {

    app.set(
        'trust proxy',
        trustedProxyIp ?? false
    );
};