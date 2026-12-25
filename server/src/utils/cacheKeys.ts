const CACHE_PREFIX = 'taskforge:cache:v1';


export const cacheKeys = {

    workspaceTaskCount: (
        workspaceId: string,
        revision: string
    ): string => {

        return `${CACHE_PREFIX}:workspace:${workspaceId.toLowerCase()}:task-count:${revision}`;
    },


    test: (
        id: string
    ): string => {

        return `${CACHE_PREFIX}:test:${id}`;
    }
};