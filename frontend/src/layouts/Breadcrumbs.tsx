"use client";

import Link from "next/link";

import {
    usePathname
} from "next/navigation";

import {
    ChevronRight
} from "lucide-react";

import { useAuth } from "@/auth/AuthContext";
import { getBreadcrumbs } from "@/config/breadcrumbs";

import styles from "./Breadcrumbs.module.css";

export default function Breadcrumbs() {
    const pathname = usePathname();
    const { role } = useAuth();

    if (!role) {
        return null;
    }

    const items = getBreadcrumbs(
        pathname,
        role
    );

    return (
        <nav aria-label="Breadcrumb">
            <ol className={styles.list}>
                {items.map((item, index) => {
                    const last =
                        index === items.length - 1;

                    return (
                        <li
                            key={`${index}-${item.label}`}
                            className={styles.item}
                        >
                            {index > 0 && (
                                <ChevronRight
                                    size={14}
                                    aria-hidden="true"
                                    className={styles.separator}
                                />
                            )}

                            {item.href ? (
                                <Link href={item.href}>
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    aria-current={
                                        last ? "page" : undefined
                                    }
                                    className={
                                        last ? styles.current : ""
                                    }
                                >
                                    {item.label}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}