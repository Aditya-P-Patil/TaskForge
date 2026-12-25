import {
    UnrecoverableError
} from 'bullmq';

import * as workspaceRepository
    from '../modules/workspaces/workspace.repository.js';

import {

    workspaceSummaryJobSchema,

    type WorkspaceSummaryResult

} from './workspaceSummary.types.js';


export const processWorkspaceSummary = async (

    data: unknown

): Promise<WorkspaceSummaryResult> => {

    const parsed =
        workspaceSummaryJobSchema.safeParse(data);


    if (!parsed.success) {

        throw new UnrecoverableError(
            'Invalid workspace summary job payload'
        );
    }


    const { workspaceId } = parsed.data;


    return workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

            const workspace =

                await tx.workspace.findUnique({

                    where: {
                        id: workspaceId
                    },

                    select: {
                        id: true
                    }
                });


            if (!workspace) {

                throw new UnrecoverableError(
                    'Workspace no longer exists'
                );
            }


            const groupedTasks =

                await tx.task.groupBy({

                    by: ['status'],

                    where: {

                        project: {
                            workspaceId
                        }
                    },

                    _count: {
                        _all: true
                    }
                });


            const byStatus = {

                TO_DO: 0,

                IN_PROGRESS: 0,

                IN_REVIEW: 0,

                DONE: 0
            };


            for (const group of groupedTasks) {

                byStatus[group.status] =
                    group._count._all;
            }


            const totalTasks =

                Object.values(byStatus).reduce(

                    (total, count) => total + count,

                    0
                );


            return {

                workspaceId,

                totalTasks,

                byStatus,

                generatedAt:
                    new Date().toISOString()
            };
        }
    );
};