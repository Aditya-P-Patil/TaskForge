export const workspaceRoom = (
    workspaceId: string
): string => {

    return `workspace:${workspaceId.toLowerCase()}`;
};


export const projectRoom = (
    workspaceId: string,
    projectId: string
): string => {

    return `project:${workspaceId.toLowerCase()}:${projectId.toLowerCase()}`;
};


export const isContextRoom = (
    room: string
): boolean => {

    return (
        room.startsWith('workspace:') ||
        room.startsWith('project:')
    );
};

export const userRoom = (
    userId: string
): string => {

    return `user:${userId.toLowerCase()}`;
};