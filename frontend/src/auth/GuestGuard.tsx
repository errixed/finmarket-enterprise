"use client";

import {
    useEffect,
    type ReactNode
} from "react";

import {
    useRouter
} from "next/navigation";

import {
    useAuth
} from "./AuthContext";

import {
    getAuthorizedRedirect
} from "@/config/routes";

import styles from "./AuthGuard.module.css";

type GuestGuardProps = {
    children: ReactNode;
};

export default function GuestGuard({
    children
}: GuestGuardProps) {
    const router = useRouter();

    const {
        status,
        role
    } = useAuth();

    useEffect(() => {
        if (
            status === "authenticated" &&
            role !== null
        ) {
            const params = new URLSearchParams(
                window.location.search
            );

            router.replace(
                getAuthorizedRedirect(
                    params.get("next"),
                    role
                )
            );
        }
    }, [status, role, router]);

    if (status === "authenticated") {
        return (
            <div
                className={styles.container}
                role="status"
            >
                <div className={styles.spinner} />

                <p>Opening your workspace...</p>
            </div>
        );
    }

    return <>{children}</>;
}