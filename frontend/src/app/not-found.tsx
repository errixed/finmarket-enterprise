import Link from "next/link";

import styles from "./not-found.module.css";

export default function NotFound() {
    return (
        <main className={styles.page}>
            <div className={styles.content}>
                <span className={styles.code}>
                    404
                </span>

                <h1>Page not found</h1>

                <p className={styles.description}>
                    The requested page does not exist or
                    is no longer available.
                </p>

                <Link
                    href="/"
                    className={styles.link}
                >
                    Return to home
                </Link>
            </div>
        </main>
    );
}