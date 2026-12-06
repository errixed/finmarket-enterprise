import { apiClient } from "@/api/apiClient";
import { encodeResourceId } from "@/utils/identifiers";

import type { User } from "@/types/auth";

import type {
    Relationship,
    RoleDefinition,
    UserPermissions,
    UserStatusUpdate
} from "../types/identity";

export const adminApi = {
    listUsers(signal?: AbortSignal) {
        return apiClient.get<User[]>(
            "/admin/users",
            { signal }
        );
    },

    getUser(id: string, signal?: AbortSignal) {
        return apiClient.get<User>(
            `/admin/users/${encodeResourceId(id)}`,
            { signal }
        );
    },

    updateUserStatus(
        id: string,
        isActive: boolean
    ) {
        return apiClient.patch<UserStatusUpdate>(
            `/admin/users/${encodeResourceId(id)}/status`,
            { isActive }
        );
    },

    listRoles(signal?: AbortSignal) {
        return apiClient.get<RoleDefinition[]>(
            "/admin/roles",
            { signal }
        );
    },

    getUserPermissions(
        id: string,
        signal?: AbortSignal
    ) {
        return apiClient.get<UserPermissions>(
            `/admin/users/${encodeResourceId(id)}/permissions`,
            { signal }
        );
    },

    listAssignments(signal?: AbortSignal) {
        return apiClient.get<Relationship[]>(
            "/admin/assignments",
            { signal }
        );
    },

    revokeAssignment(id: string) {
        return apiClient.delete<Relationship>(
            `/admin/assignments/${encodeResourceId(id)}`
        );
    }
};