import type {
    AuthStatus,
    User,
    Role,
    LoginCredentials
} from "@/types/auth";

import type {
    Permission
} from "@/config/permissions";

export type AuthContextValue = {
    status: AuthStatus;
    user: User | null;
    advisorId: string | null;
    role: Role | null;
    permissions: readonly Permission[];
    isAuthenticated: boolean;
    login: (
        credentials: LoginCredentials
    ) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
    hasRole: (...roles: Role[]) => boolean;
    hasPermission: (
        permission: Permission
    ) => boolean;
};