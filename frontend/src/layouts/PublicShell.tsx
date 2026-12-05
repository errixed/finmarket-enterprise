"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import { useAuth } from "@/auth/AuthContext";

import {
    ROUTES,
    getRoleLandingPage
} from "@/config/routes";

import Brand from "./Brand";

import styles from "./PublicShell.module.css";

type PublicShellProps = {
    children: ReactNode;
};

export default function PublicShell({
    children
}: PublicShellProps) {
    const { isAuthenticated, role } = useAuth();

    return (
        <div className={styles.shell}>
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <Brand />

                    <nav
                        className={styles.navigation}
                        aria-label="Public navigation"
                    >
                        <Link href={ROUTES.HOME}>
                            Home
                        </Link>

                        <Link href={ROUTES.ADVISORS}>
                            Find an Advisor
                        </Link>

                        {isAuthenticated && role ? (
                            <Link
                                href={getRoleLandingPage(role)}
                                className={styles.primaryLink}
                            >
                                My Workspace
                            </Link>
                        ) : (
                            <>
                                <Link href={ROUTES.LOGIN}>
                                    Sign in
                                </Link>

                                <Link
                                    href={ROUTES.REGISTER}
                                    className={styles.primaryLink}
                                >
                                    Get Started
                                </Link>
                            </>
                        )}
                    </nav>
                </div>
            </header>

            <main className={styles.main}>
                {children}
            </main>

            <footer className={styles.footer}>
                <div className={styles.footerContent}>
                    <Brand />

                    <p>
                        Financial advisory marketing and
                        client acquisition platform.
                    </p>

                    <span>
                        © FinMarket Enterprise
                    </span>
                </div>
            </footer>
        </div>
    );
}