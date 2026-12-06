import { apiClient } from "@/api/apiClient";
import { encodeResourceId } from "@/utils/identifiers";

import type {
    Relationship,
    InvitationInput
} from "../types/identity";

export const collaborationApi = {
    listInvitations(signal?: AbortSignal) {
        return apiClient.get<Relationship[]>(
            "/advisor-invitations",
            { signal }
        );
    },

    listAssignments(signal?: AbortSignal) {
        return apiClient.get<Relationship[]>(
            "/advisor-assignments",
            { signal }
        );
    },

    listRelationships(signal?: AbortSignal) {
        return apiClient.get<Relationship[]>(
            "/advisor-assignments/history",
            { signal }
        );
    },

    invite(input: InvitationInput) {
        return apiClient.post<Relationship>(
            "/advisor-invitations",
            input
        );
    },

    accept(id: string) {
        return apiClient.post<Relationship>(
            `/advisor-invitations/${encodeResourceId(id)}/accept`
        );
    },

    decline(id: string) {
        return apiClient.post<Relationship>(
            `/advisor-invitations/${encodeResourceId(id)}/decline`
        );
    },

    revoke(id: string) {
        return apiClient.delete<Relationship>(
            `/advisor-assignments/${encodeResourceId(id)}`
        );
    }
};