"use client";

import { Input, Textarea } from "@/components/ui";

import type {
    ConsultationType,
    AdvisorProfileInput
} from "@/types/auth";

import { splitSpecialties } from "../utils/validation";

import styles from "../pages/IdentityPages.module.css";

export type ProfileFormValue = {
    specialties: string;
    consultationTypes: ConsultationType[];
    bio: string;
    isPublic: boolean;
};

export const EMPTY_PROFILE: ProfileFormValue = {
    specialties: "",
    consultationTypes: [],
    bio: "",
    isPublic: false
};

export function toProfileInput(
    value: ProfileFormValue
): AdvisorProfileInput {
    return {
        specialties: splitSpecialties(
            value.specialties
        ),
        consultationTypes: value.consultationTypes,
        bio: value.bio.trim(),
        isPublic: value.isPublic
    };
}

const consultationOptions: {
    value: ConsultationType;
    label: string;
}[] = [
    { value: "ONLINE", label: "Online" },
    { value: "IN_PERSON", label: "In person" },
    { value: "PHONE", label: "Phone" }
];

type Props = {
    value: ProfileFormValue;
    onChange: (value: ProfileFormValue) => void;
    disabled?: boolean;
};

export default function AdvisorProfileFields({
    value,
    onChange,
    disabled = false
}: Props) {
    return (
        <div className={styles.profileFields}>
            <Input
                label="Specialties"
                value={value.specialties}
                hint="Separate specialties with commas."
                placeholder="Retirement Planning, Investment Planning"
                disabled={disabled}
                onChange={event => onChange({
                    ...value,
                    specialties: event.target.value
                })}
            />

            <fieldset
                className={styles.optionGroup}
                disabled={disabled}
            >
                <legend>Consultation types</legend>

                {consultationOptions.map(option => (
                    <label
                        key={option.value}
                        className={styles.checkbox}
                    >
                        <input
                            type="checkbox"
                            checked={value.consultationTypes.includes(
                                option.value
                            )}
                            onChange={event => {
                                const consultationTypes =
                                    event.target.checked
                                        ? [
                                            ...value.consultationTypes,
                                            option.value
                                        ]
                                        : value.consultationTypes.filter(
                                            item => item !== option.value
                                        );

                                onChange({
                                    ...value,
                                    consultationTypes
                                });
                            }}
                        />

                        {option.label}
                    </label>
                ))}
            </fieldset>

            <Textarea
                label="Biography"
                value={value.bio}
                maxLength={1000}
                rows={5}
                disabled={disabled}
                hint={`${value.bio.length}/1000 characters`}
                onChange={event => onChange({
                    ...value,
                    bio: event.target.value
                })}
            />

            <label className={styles.checkbox}>
                <input
                    type="checkbox"
                    checked={value.isPublic}
                    disabled={disabled}
                    onChange={event => onChange({
                        ...value,
                        isPublic: event.target.checked
                    })}
                />

                Display my profile in the public advisor directory
            </label>
        </div>
    );
}