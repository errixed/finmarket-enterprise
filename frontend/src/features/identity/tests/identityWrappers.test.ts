import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import { apiClient } from "@/api/apiClient";

import { adminApi } from "../api/adminApi";
import { collaborationApi } from "../api/collaborationApi";
import { identityApi } from "../api/identityApi";

vi.mock("@/api/apiClient", () => ({
    apiClient: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn()
    }
}));

const id = "507f1f77bcf86cd799439011";

beforeEach(() => {
    vi.clearAllMocks();
});

describe("Identity API wrappers", () => {
    it("retrieves the private advisor profile", () => {
        identityApi.getOwnAdvisorProfile();

        expect(apiClient.get).toHaveBeenCalledWith(
            "/advisors/me",
            { signal: undefined }
        );
    });

    it("retrieves relationship history", () => {
        collaborationApi.listRelationships();

        expect(apiClient.get).toHaveBeenCalledWith(
            "/advisor-assignments/history",
            { signal: undefined }
        );
    });

    it("creates invitations", () => {
        collaborationApi.invite({
            specialistEmail: "specialist@example.com"
        });

        expect(apiClient.post).toHaveBeenCalledWith(
            "/advisor-invitations",
            {
                specialistEmail: "specialist@example.com"
            }
        );
    });

    it("accepts invitations", () => {
        collaborationApi.accept(id);

        expect(apiClient.post).toHaveBeenCalledWith(
            `/advisor-invitations/${id}/accept`
        );
    });

    it("declines invitations", () => {
        collaborationApi.decline(id);

        expect(apiClient.post).toHaveBeenCalledWith(
            `/advisor-invitations/${id}/decline`
        );
    });

    it("revokes advisor relationships", () => {
        collaborationApi.revoke(id);

        expect(apiClient.delete).toHaveBeenCalledWith(
            `/advisor-assignments/${id}`
        );
    });

    it("retrieves administrative users", () => {
        adminApi.listUsers();

        expect(apiClient.get).toHaveBeenCalledWith(
            "/admin/users",
            { signal: undefined }
        );
    });

    it("retrieves administrative user details", () => {
        adminApi.getUser(id);

        expect(apiClient.get).toHaveBeenCalledWith(
            `/admin/users/${id}`,
            { signal: undefined }
        );
    });

    it("updates account status", () => {
        adminApi.updateUserStatus(id, false);

        expect(apiClient.patch).toHaveBeenCalledWith(
            `/admin/users/${id}/status`,
            { isActive: false }
        );
    });

    it("retrieves fixed roles", () => {
        adminApi.listRoles();

        expect(apiClient.get).toHaveBeenCalledWith(
            "/admin/roles",
            { signal: undefined }
        );
    });

    it("retrieves effective user permissions", () => {
        adminApi.getUserPermissions(id);

        expect(apiClient.get).toHaveBeenCalledWith(
            `/admin/users/${id}/permissions`,
            { signal: undefined }
        );
    });

    it("retrieves administrative relationships", () => {
        adminApi.listAssignments();

        expect(apiClient.get).toHaveBeenCalledWith(
            "/admin/assignments",
            { signal: undefined }
        );
    });

    it("revokes administrative relationships", () => {
        adminApi.revokeAssignment(id);

        expect(apiClient.delete).toHaveBeenCalledWith(
            `/admin/assignments/${id}`
        );
    });
});