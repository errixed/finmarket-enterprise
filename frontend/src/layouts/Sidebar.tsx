"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/auth/AuthContext";

import {
    getNavigation,
    getActiveNavigationPath
} from "@/config/navigation";

import { getRoleLandingPage } from "@/config/routes";
import { getRoleLabel } from "@/config/roleLabels";
import { getInitials } from "@/utils/formatters";

import Brand from "./Brand";

import styles from "./Sidebar.module.css";

type SidebarProps = {
    onNavigate?: () => void;
};

export default function Sidebar({
    onNavigate
}: SidebarProps) {
    const pathname = usePathname();
    const { user, role } = useAuth();

    if (!user || !role) {
        return null;
    }

    const groups = getNavigation(role);

    const activePath = getActiveNavigationPath(
        pathname,
        role
    );

    return (
        <aside className={styles.sidebar}>
            <div className={styles.brand}>
                <Brand
                    variant="light"
                    href={getRoleLandingPage(role)}
                />
            </div>

            <div className={styles.workspace}>
                <span>WORKSPACE</span>
                <strong>{getRoleLabel(role)}</strong>
            </div>

            <nav
                className={styles.navigation}
                aria-label="Workspace navigation"
            >
                {groups.map(group => (
                    <div
                        key={group.label}
                        className={styles.group}
                    >
                        <p className={styles.groupLabel}>
                            {group.label}
                        </p>

                        {group.items.map(item => {
                            const Icon = item.icon;

                            const active =
                                activePath === item.href;

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onNavigate}
                                    aria-current={
                                        active ? "page" : undefined
                                    }
                                    className={[
                                        styles.link,
                                        active ? styles.active : ""
                                    ].filter(Boolean).join(" ")}
                                >
                                    <Icon
                                        size={19}
                                        aria-hidden="true"
                                    />

                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </nav>

            <div className={styles.footer}>
                <div className={styles.avatar}>
                    {getInitials(user.name)}
                </div>

                <div className={styles.user}>
                    <strong>{user.name}</strong>
                    <span>{getRoleLabel(role)}</span>
                </div>
            </div>
        </aside>
    );
}