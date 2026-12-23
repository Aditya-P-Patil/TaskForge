import api from '../lib/api';

import type {
    CreateTaskInput,
    UpdateTaskInput,
    AssignTaskInput,
    UpdateTaskStatusInput,
    TaskQuery,
    MyTaskQuery,
    TaskResponse,
    TasksResponse,
    MyTasksResponse,
    TaskStatsResponse,
    DeleteTaskResponse
} from '../types/task.types';


const taskPath = (
    workspaceId: string,
    projectId: string
) => {

    return `/workspaces/${workspaceId}/projects/${projectId}/tasks`;

};


export const getTasks = async (
    workspaceId: string,
    projectId: string,
    query: TaskQuery = {},
    signal?: AbortSignal
) => {

    const response = await api.get<TasksResponse>(

        taskPath(workspaceId, projectId),

        {
            params: query,
            signal
        }

    );

    return response.data;
};


export const getTaskById = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    signal?: AbortSignal
) => {

    const response = await api.get<TaskResponse>(

        `${taskPath(workspaceId, projectId)}/${taskId}`,

        { signal }

    );

    return response.data;
};


export const createTask = async (
    workspaceId: string,
    projectId: string,
    input: CreateTaskInput
) => {

    const response = await api.post<TaskResponse>(

        taskPath(workspaceId, projectId),

        input

    );

    return response.data;
};


export const updateTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
) => {

    const response = await api.patch<TaskResponse>(

        `${taskPath(workspaceId, projectId)}/${taskId}`,

        input

    );

    return response.data;
};


export const deleteTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string
) => {

    const response = await api.delete<DeleteTaskResponse>(

        `${taskPath(workspaceId, projectId)}/${taskId}`

    );

    return response.data;
};


export const assignTask = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    input: AssignTaskInput
) => {

    const response = await api.patch<TaskResponse>(

        `${taskPath(workspaceId, projectId)}/${taskId}/assignee`,

        input

    );

    return response.data;
};


export const updateTaskStatus = async (
    workspaceId: string,
    projectId: string,
    taskId: string,
    input: UpdateTaskStatusInput
) => {

    const response = await api.patch<TaskResponse>(

        `${taskPath(workspaceId, projectId)}/${taskId}/status`,

        input

    );

    return response.data;
};


export const getMyTasks = async (
    query: MyTaskQuery = {},
    signal?: AbortSignal
) => {

    const response = await api.get<MyTasksResponse>(

        '/tasks/my',

        {
            params: query,
            signal
        }

    );

    return response.data;
};


export const getTaskStats = async (
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal
) => {

    const response = await api.get<TaskStatsResponse>(

        `${taskPath(workspaceId, projectId)}/stats`,

        { signal }

    );

    return response.data;
};