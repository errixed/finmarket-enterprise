import nodemailer from "nodemailer";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNCERTAIN_SMTP_CODES = new Set([
    "ETIMEDOUT",
    "ESOCKET",
    "ECONNRESET",
    "EPIPE",
    "EAI_AGAIN"
]);

const sanitizeErrorMessage = (error, secretValues = []) => {
    let message = error?.message || "Gmail SMTP delivery failed.";

    for (const secret of secretValues) {
        if (secret) {
            message = message.split(secret).join("[REDACTED]");
        }
    }

    return message.slice(0, 500);
};

const isUncertainSmtpError = (error) => {
    if (error?.outcomeUncertain === true) return true;
    if (error?.outcomeUncertain === false) return false;

    const code = String(error?.code ?? "").toUpperCase();
    if (UNCERTAIN_SMTP_CODES.has(code) || error?.name === "AbortError") {
        return true;
    }

    if (code === "EAUTH" || code === "EENVELOPE" || code === "ECONNECTION") {
        return false;
    }

    if (typeof error?.responseCode === "number" && error.responseCode >= 400) {
        return false;
    }

    const message = String(error?.message ?? "").toLowerCase();
    return (
        message.includes("timeout") ||
        message.includes("timed out") ||
        message.includes("socket") ||
        message.includes("hang up") ||
        message.includes("connection reset")
    );
};

export const sendGmailDelivery = async (job, options = {}) => {
    if (job.channel !== "EMAIL") {
        return {
            success: false,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: null,
            outcomeUncertain: false,
            errorMessage: "Gmail provider only supports EMAIL deliveries."
        };
    }

    const recipientEmail = String(job.recipientEmail ?? "").trim().toLowerCase();
    if (!EMAIL_REGEX.test(recipientEmail)) {
        return {
            success: false,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: null,
            outcomeUncertain: false,
            errorMessage: "A valid recipient email address is required."
        };
    }

    const body = String(job.content?.body ?? "").trim();
    if (!body) {
        return {
            success: false,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: null,
            outcomeUncertain: false,
            errorMessage: "Email body content is required."
        };
    }

    const user = options.user ?? process.env.GMAIL_USER;
    const pass = options.pass ?? process.env.GMAIL_APP_PASSWORD;

    if (!options.transporter && (!user || !pass)) {
        return {
            success: false,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: null,
            outcomeUncertain: false,
            errorMessage: "Gmail SMTP credentials are not configured."
        };
    }

    try {
        const transporter =
            options.transporter ??
            nodemailer.createTransport({
                service: "gmail",
                auth: { user, pass }
            });

        const info = await transporter.sendMail({
            from: user || "no-reply@finmarket.local",
            to: recipientEmail,
            subject: job.content?.subject?.trim() || "FinMarket Update",
            text: body
        });

        return {
            success: true,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: info?.messageId ? String(info.messageId) : null,
            outcomeUncertain: false,
            errorMessage: null
        };
    } catch (error) {
        return {
            success: false,
            provider: "GMAIL_SMTP",
            simulated: false,
            providerMessageId: null,
            outcomeUncertain: isUncertainSmtpError(error),
            errorMessage: sanitizeErrorMessage(error, [pass])
        };
    }
};