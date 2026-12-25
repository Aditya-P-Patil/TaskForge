import {
    createServer,
    type RequestListener,
    type ServerOptions
} from 'node:http';


type HttpServerOptions = Pick<
    ServerOptions,
    | 'requestTimeout'
    | 'headersTimeout'
    | 'keepAliveTimeout'
    | 'connectionsCheckingInterval'
    | 'maxHeaderSize'
>;


const HTTP_SERVER_OPTIONS: HttpServerOptions = {

    requestTimeout: 30_000,

    headersTimeout: 10_000,

    keepAliveTimeout: 5_000,

    connectionsCheckingInterval: 1_000,

    maxHeaderSize: 16 * 1024

};


export const createHttpServer = (
    handler: RequestListener,
    overrides: Partial<HttpServerOptions> = {}
) => {

    return createServer(
        {
            ...HTTP_SERVER_OPTIONS,
            ...overrides
        },
        handler
    );
};