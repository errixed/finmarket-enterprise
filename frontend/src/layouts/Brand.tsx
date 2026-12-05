import Link from "next/link";
import { Building2 } from "lucide-react";

import styles from "./Brand.module.css";

type BrandProps = {
    href?: string;
    variant?: "light" | "dark";
    subtitle?: string;
};

export default function Brand({
    href = "/",
    variant = "dark",
    subtitle
}: BrandProps) {
    return (
        <Link
            href={href}
            className={`${styles.brand} ${styles[variant]}`}
        >
            <span className={styles.icon}>
                <Building2 size={24} aria-hidden="true" />
            </span>

            <span className={styles.content}>
                <strong>FinMarket</strong>
                <span>{subtitle ?? "Enterprise"}</span>
            </span>
        </Link>
    );
}