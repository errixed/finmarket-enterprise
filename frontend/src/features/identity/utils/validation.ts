export function validateName(value: string): string {
    const length = value.trim().length;

    if (length < 2 || length > 100) {
        return "Name must contain 2 to 100 characters.";
    }

    return "";
}

export function validateEmail(value: string): string {
    const email = value.trim();

    if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return "Enter a valid email address.";
    }

    return "";
}

export function validatePassword(value: string): string {
    if (
        value.length < 8 ||
        new TextEncoder().encode(value).length > 1024
    ) {
        return "Password must contain at least 8 characters and no more than 1024 bytes.";
    }

    return "";
}

export function validateConfirmation(
    password: string,
    confirmation: string
): string {
    if (password !== confirmation) {
        return "Passwords do not match.";
    }

    return "";
}

export function splitSpecialties(value: string): string[] {
    return [
        ...new Set(
            value
                .split(",")
                .map(item => item.trim())
                .filter(Boolean)
        )
    ];
}