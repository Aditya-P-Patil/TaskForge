export type ProjectStatus =
    | 'PLANNING'
    | 'ACTIVE'
    | 'ON_HOLD'
    | 'COMPLETED'
    | 'ARCHIVED';

export interface Project {
    id: string;
    workspaceId: string;
    createdById: string;

    name: string;
    description: string | null;
    status: ProjectStatus;
    color: string;

    startDate: string | null;
    dueDate: string | null;

    createdAt: string;
    updatedAt: string;

    createdBy: {
        id: string;
        name: string;
        avatarUrl: string | null;
    };
}

export interface CreateProjectInput {
    name: string;
    description?: string | null;
    status?: ProjectStatus;
    color?: string;
    startDate?: string | null;
    dueDate?: string | null;
}

export type UpdateProjectInput =
    Partial<CreateProjectInput>;

export type ProjectSortBy =
    | 'createdAt'
    | 'updatedAt'
    | 'name'
    | 'dueDate';

export type ProjectSortOrder = 'asc' | 'desc';

export interface ProjectQuery {
    search?: string;
    status?: ProjectStatus;
    page?: number;
    limit?: number;
    sortBy?: ProjectSortBy;
    sortOrder?: ProjectSortOrder;
}

export interface ProjectPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ProjectsResponse {
    success: boolean;
    message: string;

    data: {
        projects: Project[];
        pagination: ProjectPagination;
    };
}

export interface ProjectResponse {
    success: boolean;
    message: string;

    data: {
        project: Project;
    };
}

export interface DeleteProjectResponse {
    success: boolean;
    message: string;

    data: {
        project: {
            id: string;
        };
    };
}