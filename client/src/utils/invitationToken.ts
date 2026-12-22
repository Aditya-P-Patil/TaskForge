const STORAGE_KEY = 'taskforge_pending_invitation';

export const isValidInvitationToken = (
    token: string
): boolean => {
    return /^[a-f0-9]{64}$/i.test(token);
};

export const getInvitationTokenFromHash = (
    hash: string
): string | null => {
    const params = new URLSearchParams(
        hash.replace(/^#/, '')
    );

    return params.get('token');
};

export const saveInvitationToken = (
    token: string
): void => {
    if (isValidInvitationToken(token)) {
        sessionStorage.setItem(STORAGE_KEY, token);
    }
};

export const getPendingInvitationToken =
    (): string | null => {

    const token = sessionStorage.getItem(STORAGE_KEY);

    return token && isValidInvitationToken(token)
        ? token
        : null;
};

export const clearInvitationToken = (): void => {
    sessionStorage.removeItem(STORAGE_KEY);
};

export const getPostLoginPath = (): string => {
    return getPendingInvitationToken()
        ? '/invite'
        : '/dashboard';
};