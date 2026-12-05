"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

import Link from "next/link";

import {
    usePathname,
    useRouter
} from "next/navigation";

import {
    ChevronDown,
    UserRound,
    ShieldCheck,
    BriefcaseBusiness,
    LogOut
} from "lucide-react";

import { useAuth } from "@/auth/AuthContext";
import { ROUTES } from "@/config/routes";
import { ROLES } from "@/types/auth";
import { getRoleLabel } from "@/config/roleLabels";
import { getInitials } from "@/utils/formatters";

import styles from "./AccountMenu.module.css";

export default function AccountMenu() {
    const router = useRouter();
    const pathname = usePathname();

    const { user, role, logout } = useAuth();

    const [openPath, setOpenPath] =
        useState<string | null>(null);

    const containerRef =
        useRef<HTMLDivElement>(null);

    const triggerRef =
        useRef<HTMLButtonElement>(null);

    const open = openPath === pathname;

    useEffect(() => {
        if (!open) {
            return;
        }

        function handleOutsideClick(
            event: PointerEvent
        ) {
            if (
                event.target instanceof Node &&
                !containerRef.current?.contains(
                    event.target
                )
            ) {
                setOpenPath(null);
            }
        }

        function handleKeyboard(
            event: KeyboardEvent
        ) {
            if (event.key === "Escape") {
                setOpenPath(null);
                triggerRef.current?.focus();
            }
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleKeyboard
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleKeyboard
            );
        };
    }, [open]);

    if (!user || !role) {
        return null;
    }

    function closeMenu() {
        setOpenPath(null);
    }

    function handleLogout() {
        closeMenu();
        logout();
        router.replace(ROUTES.LOGIN);
    }

    return (
        <div
            ref={containerRef}
            className={styles.container}
        >
            <button
                ref={triggerRef}
                type="button"
                className={styles.trigger}
                aria-label="Account options"
                aria-expanded={open}
                onClick={() => {
                    setOpenPath(open ? null : pathname);
                }}
            >
                <span className={styles.avatar}>
                    {getInitials(user.name)}
                </span>

                <span className={styles.identity}>
                    <strong>{user.name}</strong>

                    <span>{getRoleLabel(role)}</span>
                </span>

                <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={styles.chevron}
                />
            </button>

            {open && (
                <div className={styles.dropdown}>
                    <div className={styles.summary}>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                    </div>

                    <div className={styles.links}>
                        <Link
                            href={ROUTES.ACCOUNT}
                            onClick={closeMenu}
                        >
                            <UserRound size={17} />
                            My Account
                        </Link>

                        <Link
                            href={ROUTES.ACCOUNT_SECURITY}
                            onClick={closeMenu}
                        >
                            <ShieldCheck size={17} />
                            Security Settings
                        </Link>

                        {role === ROLES.ADVISOR && (
                            <Link
                                href={ROUTES.ADVISOR_PROFILE}
                                onClick={closeMenu}
                            >
                                <BriefcaseBusiness size={17} />
                                Advisor Profile
                            </Link>
                        )}
                    </div>

                    <div className={styles.footer}>
                        <button
                            type="button"
                            onClick={handleLogout}
                        >
                            <LogOut size={17} />
                            Sign out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}