const keyFor = (userId) => `rankway.activeWorkspace.${userId}`;

export function readActiveWorkspaceId(userId) {
    if (!userId || typeof window === 'undefined') {
        return null;
    }

    try {
        const value = window.localStorage.getItem(keyFor(userId));
        return value && value !== '0' ? value : null;
    } catch {
        return null;
    }
}

export function asWorkspaceList(value) {
    return Array.isArray(value) ? value : [];
}

export function writeActiveWorkspaceId(userId, workspaceId) {
    if (!userId || !workspaceId || typeof window === 'undefined') {
        return;
    }

    try {
        window.localStorage.setItem(keyFor(userId), String(workspaceId));
    } catch {
        // ignore quota / private mode
    }
}
