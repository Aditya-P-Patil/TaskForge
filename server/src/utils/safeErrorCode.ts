const allowedErrorCodes = new Set<string>([

    // Node.js infrastructure errors
    'EADDRINUSE',
    'EACCES',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND',

    // Prisma errors
    'P1000',
    'P1001',
    'P1002',
    'P1008',
    'P1017',
    'P2002',
    'P2003',
    'P2025',
    'P2034'
]);


export const getSafeErrorCode = (
    error: unknown
): string | null => {

    if (
        typeof error !== 'object' ||
        error === null ||
        !('code' in error)
    ) {

        return null;
    }


    if (
        typeof error.code === 'string' &&
        allowedErrorCodes.has(error.code)
    ) {

        return error.code;
    }


    return null;
};