export const ROLES = {
    ADMIN: "ADMIN",
    ADVISOR: "ADVISOR",
    MARKETING_SPECIALIST: "MARKETING_SPECIALIST"
} as const;

export type Role =
    typeof ROLES[keyof typeof ROLES];

export type RegistrationRole =
    | typeof ROLES.ADVISOR
    | typeof ROLES.MARKETING_SPECIALIST;

export type ConsultationType =
    | "ONLINE"
    | "IN_PERSON"
    | "PHONE";

export type User = {
    id: string;
    name: string;
    email: string;
    role: Role;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
};

export type AdvisorProfile = {
    id: string;
    userId: string;
    name: string | null;
    specialties: string[];
    consultationTypes: ConsultationType[];
    bio: string;
    isPublic: boolean;
    createdAt: string;
    updatedAt: string;
};

export type AdvisorProfileInput = {
    specialties?: string[];
    consultationTypes?: ConsultationType[];
    bio?: string;
    isPublic?: boolean;
};

export type LoginCredentials = {
    email: string;
    password: string;
};

export type RegistrationCredentials =
    | {
        name: string;
        email: string;
        password: string;
        role: typeof ROLES.ADVISOR;
        profile?: AdvisorProfileInput;
    }
    | {
        name: string;
        email: string;
        password: string;
        role: typeof ROLES.MARKETING_SPECIALIST;
        profile?: never;
    };

export type LoginData = {
    user: User;
    token: string;
    tokenType: "Bearer";
    expiresIn: string | number;
};

export type RegistrationData = {
    user: User;
    advisorProfile: AdvisorProfile | null;
};

export type CurrentUserData = {
    user: User;
    advisorId: string | null;
};

export type AccountUpdateInput = {
    name?: string;
    email?: string;
    currentPassword?: string;
};

export type PasswordChangeInput = {
    currentPassword: string;
    newPassword: string;
};

export type PasswordChangeData = {
    message: string;
};

export type AuthStatus =
    | "loading"
    | "authenticated"
    | "unauthenticated";