import { performance } from 'node:perf_hooks';


export const measureOperation = async <T>(
    operation: () => Promise<T>
) => {

    const start = performance.now();

    const result = await operation();

    const durationMs =
        performance.now() - start;

    return {
        result,
        durationMs
    };
};


export const summarizeDurations = (
    durations: number[]
) => {

    if (durations.length === 0) {
        throw new Error(
            'At least one measurement is required'
        );
    }


    const sorted = [...durations]
        .sort((a, b) => a - b);


    const total = sorted.reduce(
        (sum, value) => sum + value,
        0
    );


    const percentile = (value: number) => {

        const index =
            Math.ceil(
                (value / 100) * sorted.length
            ) - 1;

        return sorted[index]!;
    };


    return {
        samples: sorted.length,

        averageMs:
            total / sorted.length,

        minimumMs:
            sorted[0]!,

        maximumMs:
            sorted[sorted.length - 1]!,

        p50Ms:
            percentile(50),

        p95Ms:
            percentile(95)
    };
};