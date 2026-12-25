import type { Server } from 'socket.io';

import { z } from 'zod';


export const registerClusterEvent = <T>(
    io: Server,
    eventName: string,
    schema: z.ZodType<T>,
    deliverLocally: (payload: T) => Promise<void>,
    distributed = false
) => {

    const processEvent = async (
        payload: unknown
    ): Promise<boolean> => {

        const parsed = schema.safeParse(payload);

        if (!parsed.success) {
            console.warn(
                `[Cluster Events] Invalid payload: ${eventName}`
            );

            return false;
        }

        try {
            await deliverLocally(parsed.data);

            return true;

        } catch (error) {
            console.error(
                `[Cluster Events] Local delivery failed: ${eventName}`,
                error instanceof Error
                    ? error.message
                    : 'Unknown error'
            );

            return false;
        }
    };


    if (distributed) {

        io.on(
            eventName,
            (
                payload: unknown,
                acknowledge?: (success: boolean) => void
            ) => {
                void processEvent(payload)
                    .then(success => {
                        if (
                            typeof acknowledge === 'function'
                        ) {
                            acknowledge(success);
                        }
                    })
                    .catch(error => {
                        console.error(
                            '[Cluster Events] Handler failed:',
                            error
                        );
                    });
            }
        );
    }


    const publishRemotely = async (
        payload: T
    ): Promise<void> => {

        try {
            const responses =
                await io.serverSideEmitWithAck(
                    eventName,
                    payload
                );

            if (
                responses.some(
                    response => response !== true
                )
            ) {
                console.warn(
                    `[Cluster Events] Remote handler failed: ${eventName}`
                );

                return;
            }

            console.log(
                `[Cluster Events] ${eventName} | ` +
                `Remote handlers: ${responses.length}`
            );

        } catch (error) {
            console.error(
                `[Cluster Events] Remote delivery failed: ${eventName}`,
                error instanceof Error
                    ? error.message
                    : 'Unknown error'
            );
        }
    };


    return async (
        payload: T
    ): Promise<void> => {

        const parsed = schema.safeParse(payload);

        if (!parsed.success) {
            console.warn(
                `[Cluster Events] Invalid outgoing payload: ${eventName}`
            );

            return;
        }

        if (!distributed) {
            await processEvent(parsed.data);
            return;
        }

        await Promise.all([
            processEvent(parsed.data),
            publishRemotely(parsed.data)
        ]);
    };
};