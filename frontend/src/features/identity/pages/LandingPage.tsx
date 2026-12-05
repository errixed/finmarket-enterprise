"use client";

import {
    useEffect
} from "react";

import Link from "next/link";

import {
    useRouter
} from "next/navigation";

import {
    useAuth
} from "@/auth/AuthContext";

import {
    ROUTES,
    getRoleLandingPage
} from "@/config/routes";

import styles from "./LandingPage.module.css";

export default function LandingPage() {
    const router = useRouter();

    const {
        status,
        role
    } = useAuth();

    useEffect(() => {
        if (
            status === "authenticated" &&
            role
        ) {
            router.replace(
                getRoleLandingPage(role)
            );
        }
    }, [status, role, router]);

    if (status === "authenticated") {
        return (
            <section className={styles.page}>
                <p>Opening your workspace...</p>
            </section>
        );
    }

    return (
        <section className={styles.page}>
            <div className={styles.content}>
                <span className={styles.label}>
                    Financial Advisory Marketing Platform
                </span>

                <h1 className={styles.title}>
                    FinMarket Enterprise
                </h1>

                <p className={styles.description}>
                    Manage prospective clients, marketing
                    campaigns, authorized communications and
                    automated business workflows.
                </p>

                <div className={styles.actions}>
                    <Link
                        href={ROUTES.LOGIN}
                        className={styles.primaryButton}
                    >
                        Sign in
                    </Link>
                    <Link
                        href={ROUTES.REGISTER}
                        className={styles.secondaryButton}
                    >
                        Create account
                    </Link>

                    <Link
                        href={ROUTES.ADVISORS}
                        className={styles.secondaryButton}
                    >
                        Find an advisor
                    </Link>
                </div>
            </div>
        </section>
    );
}