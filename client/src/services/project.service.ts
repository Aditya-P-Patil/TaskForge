import api from '../lib/api';

import type {
    CreateProjectInput,
    UpdateProjectInput,
    ProjectQuery,
    ProjectResponse,
    ProjectsResponse,
    DeleteProjectResponse
} from '../types/project.types';

const projectPath = (workspaceId: string) =>
    `/workspaces/${workspaceId}/projects`;

export const getProjects = async (
    workspaceId: string,
    query: ProjectQuery = {},
    signal?: AbortSignal
) => {

    const response = await api.get<ProjectsResponse>(
        projectPath(workspaceId),
        {
            params: query,
            signal
        }
    );

    return response.data;
};

export const getProjectById = async (
    workspaceId: string,
    projectId: string
) => {

    const response = await api.get<ProjectResponse>(
        `${projectPath(workspaceId)}/${projectId}`
    );

    return response.data;
};

export const createProject = async (
    workspaceId: string,
    input: CreateProjectInput
) => {

    const response = await api.post<ProjectResponse>(
        projectPath(workspaceId),
        input
    );

    return response.data;
};

export const updateProject = async (
    workspaceId: string,
    projectId: string,
    input: UpdateProjectInput
) => {

    const response = await api.patch<ProjectResponse>(
        `${projectPath(workspaceId)}/${projectId}`,
        input
    );

    return response.data;
};

export const deleteProject = async (
    workspaceId: string,
    projectId: string
) => {

    const response = await api.delete<DeleteProjectResponse>(
        `${projectPath(workspaceId)}/${projectId}`
    );

    return response.data;
};