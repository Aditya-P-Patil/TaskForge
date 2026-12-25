import { writeSync } from 'node:fs';

export type LogLevel =
    | 'info'
    | 'warn'
    | 'error';


type LogValue =
    | string
    | number
    | boolean
    | null;


type LogFields = Record<string, LogValue>;


export type Logger = (
    level: LogLevel,
    event: string,
    fields?: LogFields
) => void;


export const createLogger = (

    write: (line: string) => void = line => {
        process.stdout.write(`${line}\n`);
    }

): Logger => {

    return (level, event, fields = {}) => {

        const record = {

            ...fields,

            timestamp: new Date().toISOString(),

            service: 'taskforge-server',

            processId: process.pid,

            level,

            event
        };

        write(
            JSON.stringify(record)
        );
    };
};


export const logger = createLogger();

export const exitLogger = createLogger(line => {

    try {

        writeSync(
            2,
            `${line}\n`
        );

    } catch {

        // Logging failure must not prevent
        // the process from terminating.
    }
});