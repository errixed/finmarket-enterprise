"use client";

import {
    useEffect,
    type ReactNode
} from "react";

import {
    usePathname,
    useRouter
} from "next/navigation";

import {
    useAuth
} from "./AuthContext";

import {
    ROUTES,
    canAccessRoute
} from "@/config/routes";

import styles from "./AuthGuard.module.css";
import {
    isWorkspaceRoute
} from "@/config/routes";

import NotFound from "@/app/not-found";

type ProtectedRouteProps = {
    children: ReactNode;
};

export default function ProtectedRoute({
    children
}: ProtectedRouteProps) {
    const router = useRouter();
    const pathname = usePathname();

    const {
        status,
        role
    } = useAuth();

    const knownRoute = isWorkspaceRoute(pathname);

    const authorized =
        status === "authenticated" &&
        role !== null &&
        canAccessRoute(pathname, role);

    useEffect(() => {
        if (!knownRoute) {
            return;
        }
        if (status === "loading") {
            return;
        }

        if (status === "unauthenticated") {
            const destination =
                pathname + window.location.search;

            const query = new URLSearchParams({
                next: destination
            });

            router.replace(
                `${ROUTES.LOGIN}?${query.toString()}`
            );

            return;
        }

        if (!authorized) {
            router.replace(
                ROUTES.UNAUTHORIZED
            );
        }
    }, [
        status,
        authorized,
        knownRoute,
        pathname,
        router
    ]);
    if (!knownRoute) {
        return <NotFound />;
    }
    if (!authorized) {
        return (
            <div
                className={styles.container}
                role="status"
            >
                <div className={styles.spinner} />

                <p>
                    {status === "loading"
                        ? "Verifying authentication..."
                        : "Redirecting..."}
                </p>
            </div>
        );
    }

    return <>{children}</>;
}