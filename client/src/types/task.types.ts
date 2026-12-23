export type TaskStatus =
    | 'TO_DO'
    | 'IN_PROGRESS'
    | 'IN_REVIEW'
    | 'DONE';


export type TaskPriority =
    | 'LOW'
    | 'MEDIUM'
    | 'HIGH'
    | 'URGENT';


export interface TaskUser {

    id: string;
    name: string;
    avatarUrl: string | null;

}


export interface Task {

    id: string;
    projectId: string;
    createdById: string;
    assigneeId: string | null;

    title: string;
    description: string | null;

    status: TaskStatus;
    priority: TaskPriority;
    position: number;

    startDate: string | null;
    dueDate: string | null;
    completedAt: string | null;

    createdAt: string;
    updatedAt: string;

    createdBy: TaskUser;
    assignee: TaskUser | null;

}


export interface CreateTaskInput {

    title: string;
    description?: string | null;

    status?: TaskStatus;
    priority?: TaskPriority;

    startDate?: string | null;
    dueDate?: string | null;

}


export type UpdateTaskInput =
    Partial<CreateTaskInput>;


export interface AssignTaskInput {

    assigneeId: string | null;

}


export interface UpdateTaskStatusInput {

    status: TaskStatus;

}


export type TaskSortBy =
    | 'createdAt'
    | 'updatedAt'
    | 'title'
    | 'dueDate'
    | 'priority'
    | 'position';


export type TaskSortOrder =
    | 'asc'
    | 'desc';


export interface TaskQuery {

    search?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assigneeId?: string;

    page?: number;
    limit?: number;

    sortBy?: TaskSortBy;
    sortOrder?: TaskSortOrder;

}


export type MyTaskQuery =
    Omit<TaskQuery, 'assigneeId'>;


export interface TaskPagination {

    page: number;
    limit: number;
    total: number;
    totalPages: number;

}


export interface MyTask extends Task {

    project: {

        id: string;
        name: string;
        color: string;

        workspace: {
            id: string;
            name: string;
        };

    };

}


export interface TaskStats {

    total: number;
    completed: number;
    overdue: number;
    unassigned: number;

    completionPercentage: number;

    byStatus: Record<TaskStatus, number>;

    byPriority: Record<TaskPriority, number>;

}


export interface TaskResponse {

    success: boolean;
    message: string;

    data: {
        task: Task;
    };

}


export interface TasksResponse {

    success: boolean;
    message: string;

    data: {
        tasks: Task[];
        pagination: TaskPagination;
    };

}


export interface MyTasksResponse {

    success: boolean;
    message: string;

    data: {
        tasks: MyTask[];
        pagination: TaskPagination;
    };

}


export interface TaskStatsResponse {

    success: boolean;
    message: string;

    data: {
        stats: TaskStats;
    };

}


export interface DeleteTaskResponse {

    success: boolean;
    message: string;

    data: {
        task: {
            id: string;
        };
    };

}