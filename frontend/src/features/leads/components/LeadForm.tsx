"use client";
import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Card, ConfirmDialog, Input, Select, Textarea } from "@/components/ui";
import { getErrorMessage } from "@/api/errorUtils";
import ApiError from "@/api/ApiError";
import { type LeadFormValues, type LeadSource, sources, statusLabel } from "../api/leadApi";
import styles from "./Leads.module.css";

export const initialValues: LeadFormValues = {name: "", email: "", phone: "", interest: "", source: "MANUAL", notes: "", marketingConsent: false};
type Errors = Partial<Record<keyof LeadFormValues, string>>;

export function validateLead(values: LeadFormValues): Errors {
    const errors: Errors = {};
    if (values.name.trim().length < 2 || values.name.trim().length > 100) errors.name = "Enter a name between 2 and 100 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || values.email.length > 254) errors.email = "Enter a valid email address.";
    if (!values.interest.trim() || values.interest.trim().length > 150) errors.interest = "Enter an interest up to 150 characters.";
    if (values.phone.length > 30) errors.phone = "Phone must be 30 characters or fewer.";
    if (values.notes.length > 2000) errors.notes = "Notes must be 2,000 characters or fewer.";
    return errors;
}

export default function LeadForm({initial = initialValues, onSave, onCancel}: {
    initial?: LeadFormValues; onSave: (values: LeadFormValues) => Promise<void>; onCancel: () => void;
}) {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState<Errors>({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const submitting = useRef(false);
    const update = <K extends keyof LeadFormValues>(key: K, value: LeadFormValues[K]) => {
        setValues(previous => ({...previous, [key]: value}));
        setErrors(previous => ({...previous, [key]: undefined}));
    };

    async function save() {
        if (submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setError("");
        try { await onSave({...values, name: values.name.trim(), email: values.email.trim(), interest: values.interest.trim()}); }
        catch (e) {
            if (e instanceof ApiError && ["DUPLICATE_LEAD", "DUPLICATE_RECORD"].includes(e.code)) setErrors({email: e.message});
            else setError(getErrorMessage(e));
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const next = validateLead(values);
        setErrors(next);
        if (Object.keys(next).length) return;
        if (initial.marketingConsent && !values.marketingConsent) setConfirm(true);
        else void save();
    }

    return <form noValidate onSubmit={submit} className={styles.stack}>
        {error && <Alert variant="error">{error}</Alert>}
        <Card title="Contact information">
            <div className={styles.formGrid}>
                <Input required label="Full name" value={values.name} onChange={e => update("name", e.target.value)} error={errors.name} disabled={busy} maxLength={100} />
                <Input required label="Email" type="email" value={values.email} onChange={e => update("email", e.target.value)} error={errors.email} disabled={busy} maxLength={254} />
                <Input label="Phone" type="tel" value={values.phone} onChange={e => update("phone", e.target.value)} error={errors.phone} disabled={busy} maxLength={30} />
                <Input required label="Interest" value={values.interest} onChange={e => update("interest", e.target.value)} error={errors.interest} disabled={busy} maxLength={150} />
                <Select label="Source" value={values.source} options={sources.map(source => ({value: source, label: statusLabel(source)}))} onChange={e => update("source", e.target.value as LeadSource)} disabled={busy} />
            </div>
            <div className={styles.notes}><Textarea label="Notes" value={values.notes} onChange={e => update("notes", e.target.value)} error={errors.notes} disabled={busy} maxLength={2000} /></div>
        </Card>
        <Card title="Marketing consent" description="Only grant consent when the prospective client has explicitly agreed.">
            <label className={styles.checkbox}><input type="checkbox" checked={values.marketingConsent} onChange={e => update("marketingConsent", e.target.checked)} disabled={busy} /> Lead has given marketing consent</label>
        </Card>
        <div className={styles.actions}><Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button><Button type="submit" loading={busy}>Save lead</Button></div>
        <ConfirmDialog open={confirm} title="Withdraw marketing consent?" description="Future marketing delivery for this lead will be blocked." confirmLabel="Withdraw and save" onClose={() => setConfirm(false)} onConfirm={save} />
    </form>;
}
