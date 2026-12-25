import { Router } from 'express';


type HealthCheck = () =>
    boolean | Promise<boolean>;


interface HealthOptions {

    isAcceptingTraffic: () => boolean;

    checks: HealthCheck[];

    timeoutMs?: number;
}


const createBoundedCheck = (
    check: HealthCheck,
    timeoutMs: number
) => {

    let pending: Promise<boolean> | undefined;


    return async (): Promise<boolean> => {

        if (!pending) {

            const execution = Promise.resolve()
                .then(check)
                .then(
                    result => result === true,
                    () => false
                );


            pending = execution;


            void execution.then(() => {

                if (pending === execution) {

                    pending = undefined;
                }
            });
        }


        const current = pending;


        let timer:
            ReturnType<typeof setTimeout>
            | undefined;


        try {

            return await Promise.race([

                current,

                new Promise<boolean>(resolve => {

                    timer = setTimeout(

                        () => resolve(false),

                        timeoutMs
                    );
                })
            ]);

        } finally {

            if (timer !== undefined) {

                clearTimeout(timer);
            }
        }
    };
};


export const createHealthRouter = (
    options: HealthOptions
) => {

    const router = Router();

    const timeoutMs =
        options.timeoutMs ?? 2000;


    const checks = options.checks.map(

        check => createBoundedCheck(
            check,
            timeoutMs
        )
    );


    router.use((_req, res, next) => {

        res.setHeader(
            'Cache-Control',
            'no-store'
        );

        next();
    });


    router.get('/live', (_req, res) => {

        res.status(200).json({

            status: 'alive'
        });
    });


    router.get('/ready', async (_req, res) => {

        if (!options.isAcceptingTraffic()) {

            res.status(503).json({

                status: 'not_ready'
            });

            return;
        }


        const results = await Promise.all(

            checks.map(check => check())
        );


        const ready =

            options.isAcceptingTraffic() &&

            results.every(Boolean);


        res.status(ready ? 200 : 503).json({

            status: ready
                ? 'ready'
                : 'not_ready'
        });
    });


    return router;
};