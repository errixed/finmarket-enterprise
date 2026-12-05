"use client";

import { useRouter } from "next/navigation";

import { LogOut } from "lucide-react";

import { useAuth } from "./AuthContext";

import { ROUTES } from "@/config/routes";

import Button from "@/components/ui/Button";

export default function LogoutButton() {
    const router = useRouter();

    const {
        logout,
        isAuthenticated
    } = useAuth();

    function handleLogout() {
        logout();
        router.replace(ROUTES.LOGIN);
    }

    if (!isAuthenticated) {
        return null;
    }

    return (
        <Button
            variant="secondary"
            icon={<LogOut size={18} />}
            onClick={handleLogout}
        >
            Sign out
        </Button>
    );
}