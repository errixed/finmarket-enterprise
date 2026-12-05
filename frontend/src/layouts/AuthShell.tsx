import type { ReactNode } from "react";

import Brand from "./Brand";

import styles from "./AuthShell.module.css";

type AuthShellProps = {
    children: ReactNode;
};

export default function AuthShell({
    children
}: AuthShellProps) {
    return (
        <main className={styles.shell}>
            <section className={styles.brandPanel}>
                <Brand
                    variant="light"
                    href="/"
                />

                <div className={styles.brandContent}>
                    <h1>
                        Your financial marketing workspace.
                    </h1>

                    <p>
                        Manage prospective clients,
                        campaigns, collaboration,
                        communications and automated
                        workflows in one platform.
                    </p>
                </div>

                <p className={styles.footer}>
                    FinMarket Enterprise
                </p>
            </section>

            <section className={styles.formPanel}>
                <div className={styles.formContainer}>
                    {children}
                </div>
            </section>
        </main>
    );
}