import redis from '../config/redis.js';

import type { ZodType } from 'zod';


interface CacheAsideOptions<T> {

    key: string;

    ttlSeconds: number;

    schema: ZodType<T>;

    loader: () => Promise<T>;
}


export const cacheAside = async <T>(

    options: CacheAsideOptions<T>

): Promise<T> => {

    const {
        key,
        ttlSeconds,
        schema,
        loader
    } = options;


    if (

        !Number.isSafeInteger(ttlSeconds) ||

        ttlSeconds <= 0

    ) {

        throw new Error(
            'Cache TTL must be a positive integer'
        );
    }


    // Attempt to retrieve cached data.

    if (redis?.status === 'ready') {

        try {

            const cachedValue =
                await redis.get(key);


            if (cachedValue !== null) {

                const parsedValue =
                    schema.safeParse(
                        JSON.parse(cachedValue)
                    );


                if (parsedValue.success) {

                    return parsedValue.data;
                }
            }

        } catch {

            // Redis or cached data may be unavailable.
            // Continue using the database.
        }
    }


    // Cache miss or Redis unavailable.

    const freshValue = await loader();


    // Attempt to populate the cache.

    if (redis?.status === 'ready') {

        try {

            const serializedValue =
                JSON.stringify(freshValue);


            if (serializedValue !== undefined) {

                await redis.set(

                    key,

                    serializedValue,

                    'EX',

                    ttlSeconds
                );
            }

        } catch {

            // A cache write failure must not
            // prevent returning database data.
        }
    }


    return freshValue;
};


export const invalidateCache = async (

    key: string

): Promise<boolean> => {

    if (redis?.status !== 'ready') {

        return false;
    }


    try {

        await redis.del(key);

        return true;

    } catch {

        return false;
    }
};