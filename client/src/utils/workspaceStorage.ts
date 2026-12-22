const getStorageKey = (userId: string) =>
    `taskforge:active-workspace:${userId}`;

export const getSavedWorkspace = (
    userId: string
): string | null => {

    try {
        return localStorage.getItem(
            getStorageKey(userId)
        );
    } catch {
        return null;
    }
};

export const saveActiveWorkspace = (
    userId: string,
    workspaceId: string | null
) => {

    try {

        const key = getStorageKey(userId);

        if (workspaceId) {
            localStorage.setItem(key, workspaceId);
        } else {
            localStorage.removeItem(key);
        }

    } catch {
        // Workspace selection still works without storage.
    }
};