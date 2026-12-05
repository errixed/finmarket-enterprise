import type { Role } from "@/types/auth";

export type RelationshipStatus =
    | "PENDING"
    | "ACCEPTED"
    | "DECLINED"
    | "REVOKED";

export type RelationshipUser = {
    _id: string;
    name: string;
    email?: string;
    role?: Role;
};

export type RelationshipAdvisor = {
    _id: string;
    userId: string | RelationshipUser | null;
};

export type Relationship = {
    _id: string;
    advisorId: string | RelationshipAdvisor | null;
    specialistUserId: string | RelationshipUser | null;
    status: RelationshipStatus;
    acceptedAt?: string | null;
    revokedAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type InvitationInput =
    | {
        specialistEmail: string;
        specialistUserId?: never;
    }
    | {
        specialistUserId: string;
        specialistEmail?: never;
    };

export type RoleDefinition = {
    role: Role;
    permissions: string[];
};

export type UserPermissions = {
    userId: string;
    role: Role;
    isActive: boolean;
    permissions: string[];
};

export type UserStatusUpdate = {
    id: string;
    name: string;
    email: string;
    role: Role;
    isActive: boolean;
};