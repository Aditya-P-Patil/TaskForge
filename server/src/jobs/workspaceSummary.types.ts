import { z } from 'zod';


export const WORKSPACE_SUMMARY_QUEUE =
    'taskforge-workspace-summary';


export const WORKSPACE_SUMMARY_JOB =
    'generate-workspace-summary';


export const workspaceSummaryJobSchema = z.object({

    workspaceId: z.string().uuid()

}).strict();


export type WorkspaceSummaryJobData =

    z.infer<typeof workspaceSummaryJobSchema>;


export interface WorkspaceSummaryResult {

    workspaceId: string;

    totalTasks: number;

    byStatus: {

        TO_DO: number;

        IN_PROGRESS: number;

        IN_REVIEW: number;

        DONE: number;
    };

    generatedAt: string;
}

export const RETRY_PROBE_JOB =
    'retry-probe';


export const retryProbeJobSchema = z.object({

    failures: z.number()
        .int()
        .min(0)
        .max(3)

}).strict();


export type RetryProbeJobData =

    z.infer<typeof retryProbeJobSchema>;


export interface RetryProbeResult {

    attempt: number;

    simulatedFailures: number;

    successful: boolean;
}