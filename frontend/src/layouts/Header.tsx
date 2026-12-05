"use client";

import { Menu } from "lucide-react";

import Breadcrumbs from "./Breadcrumbs";
import AccountMenu from "./AccountMenu";

import styles from "./Header.module.css";

type HeaderProps = {
    onOpenSidebar: () => void;
    sidebarOpen: boolean;
};

export default function Header({
    onOpenSidebar,
    sidebarOpen
}: HeaderProps) {
    return (
        <header className={styles.header}>
            <div className={styles.left}>
                <button
                    type="button"
                    className={styles.menuButton}
                    aria-label="Open navigation"
                    aria-expanded={sidebarOpen}
                    onClick={onOpenSidebar}
                >
                    <Menu size={22} />
                </button>

                <div className={styles.breadcrumbs}>
                    <Breadcrumbs />
                </div>
            </div>

            <AccountMenu />
        </header>
    );
}