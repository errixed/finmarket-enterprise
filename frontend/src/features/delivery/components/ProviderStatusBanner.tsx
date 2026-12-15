"use client";

import { StatusBadge } from "@/components/ui";
import {
    formatDeliveryProviderLabel,
    type SafeProviderStatus
} from "../types/delivery";
import styles from "./Delivery.module.css";

type ProviderStatusBannerProps = {
    providerStatus: SafeProviderStatus | null;
};

export default function ProviderStatusBanner({
    providerStatus
}: ProviderStatusBannerProps) {
    if (!providerStatus) {
        return null;
    }

    const { email, facebook } = providerStatus;

    return (
        <section
            aria-label="Delivery provider mode"
            className={styles.providerBar}
        >
            <div className={styles.providerGroup}>
                <div className={styles.providerItem}>
                    <strong>Email:</strong>
                    <span>{formatDeliveryProviderLabel(email.provider)}</span>
                    <StatusBadge
                        status={email.simulated ? "SIMULATED" : "LIVE"}
                        label={
                            email.simulated
                                ? "Simulated (Mock)"
                                : email.configured
                                  ? "Live Provider"
                                  : "Not Configured"
                        }
                        variant={
                            email.simulated
                                ? "info"
                                : email.configured
                                  ? "success"
                                  : "warning"
                        }
                    />
                </div>

                <div className={styles.providerItem}>
                    <strong>Facebook:</strong>
                    <span>{formatDeliveryProviderLabel(facebook.provider)}</span>
                    <StatusBadge
                        status={facebook.simulated ? "SIMULATED" : "LIVE"}
                        label={
                            facebook.simulated
                                ? "Simulated (Mock)"
                                : facebook.configured
                                  ? "Live Provider"
                                  : "Not Configured"
                        }
                        variant={
                            facebook.simulated
                                ? "info"
                                : facebook.configured
                                  ? "success"
                                  : "warning"
                        }
                    />
                </div>
            </div>

            <span className={styles.providerCaption}>
                Provider mode is controlled by server configuration.
            </span>
        </section>
    );
}