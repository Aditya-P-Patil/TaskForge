import {
    publishWorkspaceContentChange
} from '../../realtime/workspace.events.js';

import { AppError } from '../../utils/AppError.js';

import * as projectRepository
    from './project.repository.js';

import * as workspaceRepository
    from '../workspaces/workspace.repository.js';

import {
    requireMembership,
    requirePermission
} from '../workspaces/workspace.authorization.js';

import type {
    Permission
} from '../workspaces/workspace.permissions.js';

import type {
    Prisma
} from '../../generated/prisma/client.js';

import type {
    CreateProjectInput,
    UpdateProjectInput,
    ProjectQuery
} from './project.types.js';

const withProjectPermission = async <T>(
    workspaceId: string,
    userId: string,
    permission: Permission,
    operation: (
        tx: Prisma.TransactionClient
    ) => Promise<T>
): Promise<T> => {

    return workspaceRepository.withWorkspaceTransaction(

        workspaceId,

        async tx => {

            const membership = requireMembership(
                await workspaceRepository.findMembership(
                    workspaceId,
                    userId,
                    tx
                )
            );

            requirePermission(
                membership.role,
                permission
            );

            return operation(tx);
        }
    );
};

const requireProject = <T>(
    project: T | null
): T => {

    if (!project) {
        throw new AppError(
            'Project not found',
            404,
            'PROJECT_NOT_FOUND'
        );
    }

    return project;
};

export const createProject = async (
    workspaceId: string,
    userId: string,
    input: CreateProjectInput
) => {

    return withProjectPermission(

        workspaceId,
        userId,
        'PROJECT_CREATE',

        tx => projectRepository.createProject(
            workspaceId,
            userId,
            input,
            tx
        )
    );
};

export const getWorkspaceProjects = async (
    workspaceId: string,
    userId: string,
    query: ProjectQuery
) => {

    return withProjectPermission(

        workspaceId,
        userId,
        'PROJECT_VIEW',

        tx => projectRepository.findWorkspaceProjects(
            workspaceId,
            query,
            tx
        )
    );
};

export const getProject = async (
    workspaceId: string,
    projectId: string,
    userId: string
) => {

    return withProjectPermission(

        workspaceId,
        userId,
        'PROJECT_VIEW',

        async tx => {

            return requireProject(
                await projectRepository.findProjectById(
                    workspaceId,
                    projectId,
                    tx
                )
            );
        }
    );
};

export const updateProject = async (
    workspaceId: string,
    projectId: string,
    userId: string,
    input: UpdateProjectInput
) => {

    return withProjectPermission(

        workspaceId,
        userId,
        'PROJECT_UPDATE',

        async tx => {

            const project = requireProject(
                await projectRepository.findProjectById(
                    workspaceId,
                    projectId,
                    tx
                )
            );

            const startDate =
                input.startDate === undefined
                    ? project.startDate
                    : input.startDate === null
                        ? null
                        : new Date(input.startDate);

            const dueDate =
                input.dueDate === undefined
                    ? project.dueDate
                    : input.dueDate === null
                        ? null
                        : new Date(input.dueDate);

            if (
                startDate &&
                dueDate &&
                dueDate < startDate
            ) {
                throw new AppError(
                    'Due date cannot be before start date',
                    400,
                    'INVALID_PROJECT_DATES'
                );
            }

            return projectRepository.updateProject(
                workspaceId,
                projectId,
                input,
                tx
            );
        }
    );
};

export const deleteProject = async (

    workspaceId: string,
    projectId: string,
    userId: string

) => {

    const result = await withProjectPermission(

        workspaceId,
        userId,
        'PROJECT_DELETE',

        async tx => {

            requireProject(

                await projectRepository.findProjectById(
                    workspaceId,
                    projectId,
                    tx
                )
            );


            const deletedProject =

                await projectRepository.deleteProject(

                    workspaceId,

                    projectId,

                    tx
                );


            await workspaceRepository
                .bumpWorkspaceTaskCountRevision(

                    workspaceId,

                    tx
                );


            return deletedProject;
        }
    );


    await publishWorkspaceContentChange(
        workspaceId,
        {
            kind: 'PROJECT_DELETED',
            projectId
        }
    );


    return result;
};