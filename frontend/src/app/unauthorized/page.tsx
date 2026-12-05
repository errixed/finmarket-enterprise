"use client";

import Link from "next/link";

import {
    ShieldAlert
} from "lucide-react";

import {
    useAuth
} from "@/auth/AuthContext";

import {
    ROUTES,
    getRoleLandingPage
} from "@/config/routes";

import LogoutButton from "@/auth/LogoutButton";

import styles from "./page.module.css";

export default function UnauthorizedPage() {
    const { role } = useAuth();

    const destination = role
        ? getRoleLandingPage(role)
        : ROUTES.LOGIN;

    return (
        <main className={styles.page}>
            <section className={styles.card}>
                <div className={styles.icon}>
                    <ShieldAlert size={36} />
                </div>

                <span className={styles.code}>
                    403
                </span>

                <h1>Access denied</h1>

                <p>
                    You do not have permission to access
                    this page or perform this operation.
                </p>

                <div className={styles.actions}>
                    <Link
                        href={destination}
                        className={styles.button}
                    >
                        {role
                            ? "Return to workspace"
                            : "Sign in"}
                    </Link>

                    <LogoutButton />
                </div>
            </section>
        </main>
    );
}