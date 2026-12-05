import type { ReactNode } from "react";

import PublicShell from "@/layouts/PublicShell";

type PublicLayoutProps = {
    children: ReactNode;
};

export default function PublicLayout({
    children
}: PublicLayoutProps) {
    return (
        <PublicShell>
            {children}
        </PublicShell>
    );
}