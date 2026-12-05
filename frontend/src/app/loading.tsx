import styles from "./loading.module.css";

export default function Loading() {
    return (
        <main
            className={styles.container}
            role="status"
            aria-live="polite"
        >
            <div className={styles.spinner} />

            <p>Loading FinMarket Enterprise...</p>
        </main>
    );
}