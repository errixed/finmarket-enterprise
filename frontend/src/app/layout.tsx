import type { Metadata } from "next";
import type { ReactNode } from "react";
import AppProviders from "@/layouts/AppProviders";

import "@/styles/global.css";

export const metadata: Metadata = {
    title: {
        default: "FinMarket Enterprise",
        template: "%s | FinMarket Enterprise"
    },
    description:
        "Financial advisory marketing and client acquisition platform."
};

type RootLayoutProps = {
    children: ReactNode;
};

export default function RootLayout({
    children
}: RootLayoutProps) {
    return (
        <html lang="en">
            <body>
                <AppProviders>
                    {children}
                </AppProviders>
            </body>
        </html>
    );
}