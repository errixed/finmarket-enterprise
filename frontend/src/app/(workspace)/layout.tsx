import type { ReactNode } from "react";

import ProtectedRoute from "@/auth/ProtectedRoute";
import WorkspaceShell from "@/layouts/WorkspaceShell";

type WorkspaceLayoutProps = {
    children: ReactNode;
};

export default function WorkspaceLayout({
    children
}: WorkspaceLayoutProps) {
    return (
        <ProtectedRoute>
            <WorkspaceShell>
                {children}
            </WorkspaceShell>
        </ProtectedRoute>
    );
}