import { ROLES, type Role } from "@/types/auth";

export const ROLE_LABELS: Record<Role, string> = {
    [ROLES.ADMIN]: "Administrator",
    [ROLES.ADVISOR]: "Financial Advisor",
    [ROLES.MARKETING_SPECIALIST]: "Marketing Specialist"
};

export function getRoleLabel(role: Role): string {
    return ROLE_LABELS[role];
}