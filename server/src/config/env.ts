import 'dotenv/config';

import { envSchema } from './env.schema.js';


const result = envSchema.safeParse(process.env);


if (!result.success) {

    console.error(
        'Invalid environment configuration:',
        result.error.issues.map(issue => ({
            field: issue.path.join('.'),
            message: issue.message
        }))
    );

    process.exit(1);
}


export const env = result.data;