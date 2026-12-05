"use client";

import {
    useCallback,
    useState,
    type ReactNode
} from "react";

import { usePathname } from "next/navigation";

import Sidebar from "./Sidebar";
import Header from "./Header";
import MobileSidebar from "./MobileSidebar";

import styles from "./WorkspaceShell.module.css";

type WorkspaceShellProps = {
    children: ReactNode;
};

export default function WorkspaceShell({
    children
}: WorkspaceShellProps) {
    const pathname = usePathname();

    const [openPath, setOpenPath] =
        useState<string | null>(null);

    const sidebarOpen =
        openPath === pathname;

    const closeSidebar = useCallback(() => {
        setOpenPath(null);
    }, []);

    return (
        <div className={styles.shell}>
            <a
                href="#workspace-content"
                className={styles.skipLink}
            >
                Skip to content
            </a>

            <div className={styles.desktopSidebar}>
                <Sidebar />
            </div>

            <MobileSidebar
                open={sidebarOpen}
                onClose={closeSidebar}
            />

            <div className={styles.workspace}>
                <Header
                    sidebarOpen={sidebarOpen}
                    onOpenSidebar={() => {
                        setOpenPath(pathname);
                    }}
                />

                <main
                    id="workspace-content"
                    tabIndex={-1}
                    className={styles.main}
                >
                    <div className={styles.content}>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}