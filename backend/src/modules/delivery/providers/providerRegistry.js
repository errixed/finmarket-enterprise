import { sendMockDelivery } from "./mockProvider.js";
import { sendGmailDelivery } from "./gmailProvider.js";
import { sendFacebookDelivery } from "./facebookProvider.js";

const isPopulatedSecret = (value) => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    return (
        trimmed.length > 0 &&
        !trimmed.toUpperCase().startsWith("REPLACE_")
    );
};

export const resolveProviderName = (channel, env = process.env) => {
    if (channel === "EMAIL") {
        const mode = String(env.DELIVERY_EMAIL_PROVIDER ?? "mock")
            .trim()
            .toLowerCase();
        return mode === "gmail" ? "GMAIL_SMTP" : "MOCK_EMAIL";
    }

    if (channel === "FACEBOOK") {
        const mode = String(env.DELIVERY_FACEBOOK_PROVIDER ?? "mock")
            .trim()
            .toLowerCase();
        return mode === "meta" ? "META_FACEBOOK" : "MOCK_FACEBOOK";
    }

    return null;
};

export const getSafeProviderStatus = (env = process.env) => {
    const emailProvider = resolveProviderName("EMAIL", env);
    const facebookProvider = resolveProviderName("FACEBOOK", env);

    const emailSimulated = emailProvider === "MOCK_EMAIL";
    const facebookSimulated = facebookProvider === "MOCK_FACEBOOK";

    return {
        email: {
            provider: emailProvider,
            mode: emailSimulated ? "MOCK" : "REAL",
            simulated: emailSimulated,
            configured: emailSimulated
                ? true
                : isPopulatedSecret(env.GMAIL_USER) &&
                  isPopulatedSecret(env.GMAIL_APP_PASSWORD)
        },
        facebook: {
            provider: facebookProvider,
            mode: facebookSimulated ? "MOCK" : "REAL",
            simulated: facebookSimulated,
            configured: facebookSimulated
                ? true
                : isPopulatedSecret(env.META_PAGE_ID) &&
                  isPopulatedSecret(env.META_ACCESS_TOKEN)
        }
    };
};

export const dispatchToProvider = async (job, options = {}) => {
    const providerName =
        options.providerOverride ?? resolveProviderName(job.channel, options.env);

    if (providerName === "GMAIL_SMTP") {
        return sendGmailDelivery(job, options);
    }

    if (providerName === "META_FACEBOOK") {
        return sendFacebookDelivery(job, options);
    }

    return sendMockDelivery(job);
};