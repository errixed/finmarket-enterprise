"use client";

import styles from "./error.module.css";

type ErrorPageProps = {
    error: Error & {
        digest?: string;
    };
    reset: () => void;
};

export default function ErrorPage({
    reset
}: ErrorPageProps) {
    return (
        <main className={styles.page}>
            <div
                className={styles.content}
                role="alert"
            >
                <h1>Something went wrong</h1>

                <p className={styles.description}>
                    The requested operation could not be
                    completed. Please try again.
                </p>

                <button
                    type="button"
                    onClick={reset}
                    className={styles.button}
                >
                    Try again
                </button>
            </div>
        </main>
    );
}