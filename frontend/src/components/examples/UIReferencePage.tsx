"use client";

import {
    useMemo,
    useState,
    type FormEvent
} from "react";

import {
    Plus,
    Pencil,
    Trash2,
    Eye,
    Search
} from "lucide-react";

import {
    PageHeader,
    Card,
    Button,
    Input,
    Select,
    Textarea,
    DataTable,
    Pagination,
    StatusBadge,
    Modal,
    ConfirmDialog,
    Alert,
    useToast,
    type DataTableColumn,
    type TableSort
} from "@/components/ui";

import { formatDate } from "@/utils/formatters";

import styles from "./UIReferencePage.module.css";

type ReferenceRecord = {
    id: string;
    name: string;
    email: string;
    status: "ACTIVE" | "INACTIVE" | "PENDING";
    description: string;
    updatedAt: string;
};

type ReferenceForm = Omit<
    ReferenceRecord,
    "id" | "updatedAt"
>;

type FormErrors = Partial<
    Record<keyof ReferenceForm, string>
>;

const INITIAL_RECORDS: ReferenceRecord[] = [
    {
        id: "1",
        name: "Reference Record One",
        email: "record1@example.com",
        status: "ACTIVE",
        description: "Synthetic demonstration record.",
        updatedAt: "2026-12-01T12:00:00Z"
    },
    {
        id: "2",
        name: "Reference Record Two",
        email: "record2@example.com",
        status: "PENDING",
        description: "Synthetic pending record.",
        updatedAt: "2026-12-02T12:00:00Z"
    },
    {
        id: "3",
        name: "Reference Record Three",
        email: "record3@example.com",
        status: "INACTIVE",
        description: "Synthetic inactive record.",
        updatedAt: "2026-12-03T12:00:00Z"
    }
];

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "PENDING", label: "Pending" },
    { value: "INACTIVE", label: "Inactive" }
];

const EMPTY_FORM: ReferenceForm = {
    name: "",
    email: "",
    status: "ACTIVE",
    description: ""
};

export default function UIReferencePage() {
    const toast = useToast();

    const [records, setRecords] =
        useState(INITIAL_RECORDS);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [sort, setSort] = useState<TableSort>({
        key: "name",
        direction: "asc"
    });

    const [selected, setSelected] =
        useState<ReferenceRecord | null>(null);

    const [editingId, setEditingId] =
        useState<string | null>(null);

    const [deleteTarget, setDeleteTarget] =
        useState<ReferenceRecord | null>(null);

    const [formOpen, setFormOpen] = useState(false);

    const [form, setForm] =
        useState<ReferenceForm>(EMPTY_FORM);

    const [errors, setErrors] =
        useState<FormErrors>({});

    const filteredRecords = useMemo(() => {
        const query = search.trim().toLowerCase();

        return records
            .filter(record => {
                const matchesSearch =
                    record.name.toLowerCase().includes(query) ||
                    record.email.toLowerCase().includes(query);

                const matchesStatus =
                    !status || record.status === status;

                return matchesSearch && matchesStatus;
            })
            .sort((first, second) => {
                let comparison = 0;

                if (sort.key === "name") {
                    comparison =
                        first.name.localeCompare(second.name);
                }

                if (sort.key === "updatedAt") {
                    comparison =
                        new Date(first.updatedAt).getTime() -
                        new Date(second.updatedAt).getTime();
                }

                return sort.direction === "asc"
                    ? comparison
                    : -comparison;
            });
    }, [records, search, status, sort]);

    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(filteredRecords.length / pageSize)
        )
    );

    const visibleRecords = filteredRecords.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const columns: DataTableColumn<ReferenceRecord>[] = [
        {
            key: "name",
            header: "Name",
            sortable: true,
            render: record => (
                <div className={styles.recordName}>
                    <strong>{record.name}</strong>
                    <span>{record.email}</span>
                </div>
            )
        },
        {
            key: "status",
            header: "Status",
            render: record => (
                <StatusBadge status={record.status} />
            )
        },
        {
            key: "updatedAt",
            header: "Last updated",
            sortable: true,
            render: record => formatDate(record.updatedAt)
        }
    ];

    function openCreate() {
        setEditingId(null);
        setForm({ ...EMPTY_FORM });
        setErrors({});
        setFormOpen(true);
    }

    function openEdit(record: ReferenceRecord) {
        setSelected(null);
        setEditingId(record.id);

        setForm({
            name: record.name,
            email: record.email,
            status: record.status,
            description: record.description
        });

        setErrors({});
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setEditingId(null);
        setForm({ ...EMPTY_FORM });
        setErrors({});
    }

    function updateField<K extends keyof ReferenceForm>(
        key: K,
        value: ReferenceForm[K]
    ) {
        setForm(previous => ({
            ...previous,
            [key]: value
        }));

        setErrors(previous => ({
            ...previous,
            [key]: undefined
        }));
    }

    function saveRecord(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        const nextErrors: FormErrors = {};

        if (!form.name.trim()) {
            nextErrors.name = "Name is required.";
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                form.email.trim()
            )
        ) {
            nextErrors.email =
                "Enter a valid email address.";
        }

        if (!form.description.trim()) {
            nextErrors.description =
                "Description is required.";
        }

        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        const record: ReferenceRecord = {
            ...form,
            id: editingId ?? crypto.randomUUID(),
            name: form.name.trim(),
            email: form.email.trim(),
            description: form.description.trim(),
            updatedAt: new Date().toISOString()
        };

        if (editingId) {
            setRecords(previous =>
                previous.map(item =>
                    item.id === editingId
                        ? record
                        : item
                )
            );

            toast.success("Record updated successfully.");
        } else {
            setRecords(previous => [
                ...previous,
                record
            ]);

            toast.success("Record created successfully.");
        }

        setPage(1);
        closeForm();
    }

    function removeRecord() {
        if (!deleteTarget) {
            return;
        }

        setRecords(previous =>
            previous.filter(
                record => record.id !== deleteTarget.id
            )
        );

        setPage(1);

        toast.success("Record removed successfully.");
    }

    return (
        <main className={styles.page}>
            <PageHeader
                title="Shared UI Reference"
                description="Reference implementation of shared components."
                actions={
                    <Button
                        icon={<Plus size={18} />}
                        onClick={openCreate}
                    >
                        Create record
                    </Button>
                }
            />

            <Alert variant="info">
                All records on this page are synthetic.
                Changes are temporary and are not saved
                to MongoDB.
            </Alert>

            <Card
                title="Record directory"
                padding="none"
                footer={
                    <Pagination
                        page={currentPage}
                        pageSize={pageSize}
                        total={filteredRecords.length}
                        onPageChange={setPage}
                        onPageSizeChange={size => {
                            setPageSize(size);
                            setPage(1);
                        }}
                    />
                }
            >
                <div className={styles.filters}>
                    <div className={styles.search}>
                        <Input
                            label="Search records"
                            placeholder="Search by name or email"
                            value={search}
                            onChange={event => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />
                    </div>

                    <div className={styles.filter}>
                        <Select
                            label="Status"
                            placeholder="All statuses"
                            options={STATUS_OPTIONS}
                            value={status}
                            onChange={event => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                        />
                    </div>

                    <Button
                        variant="secondary"
                        icon={<Search size={16} />}
                        onClick={() => {
                            setSearch("");
                            setStatus("");
                            setPage(1);
                        }}
                    >
                        Reset
                    </Button>
                </div>

                <DataTable
                    columns={columns}
                    data={visibleRecords}
                    getRowId={record => record.id}
                    sort={sort}
                    onSortChange={nextSort => {
                        setSort(nextSort);
                        setPage(1);
                    }}
                    emptyTitle="No matching records"
                    emptyDescription="Change the search filters or create a new record."
                    emptyAction={
                        <Button onClick={openCreate}>
                            Create record
                        </Button>
                    }
                    actions={record => (
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`View ${record.name}`}
                                onClick={() => {
                                    setSelected(record);
                                }}
                            >
                                <Eye size={16} />
                            </Button>

                            <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Edit ${record.name}`}
                                onClick={() => {
                                    openEdit(record);
                                }}
                            >
                                <Pencil size={16} />
                            </Button>

                            <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${record.name}`}
                                onClick={() => {
                                    setDeleteTarget(record);
                                }}
                            >
                                <Trash2 size={16} />
                            </Button>
                        </>
                    )}
                />
            </Card>

            <Modal
                open={selected !== null}
                title="Record details"
                onClose={() => {
                    setSelected(null);
                }}
                footer={
                    <>
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setSelected(null);
                            }}
                        >
                            Close
                        </Button>

                        {selected && (
                            <Button
                                onClick={() => {
                                    openEdit(selected);
                                }}
                            >
                                Edit record
                            </Button>
                        )}
                    </>
                }
            >
                {selected && (
                    <dl className={styles.details}>
                        <dt>Name</dt>
                        <dd>{selected.name}</dd>

                        <dt>Email</dt>
                        <dd>{selected.email}</dd>

                        <dt>Status</dt>
                        <dd>
                            <StatusBadge
                                status={selected.status}
                            />
                        </dd>

                        <dt>Updated</dt>
                        <dd>
                            {formatDate(selected.updatedAt)}
                        </dd>

                        <dt>Description</dt>
                        <dd>{selected.description}</dd>
                    </dl>
                )}
            </Modal>

            <Modal
                open={formOpen}
                title={
                    editingId
                        ? "Edit record"
                        : "Create record"
                }
                onClose={closeForm}
                closeOnBackdrop={false}
                footer={
                    <>
                        <Button
                            variant="secondary"
                            onClick={closeForm}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            form="reference-form"
                        >
                            Save record
                        </Button>
                    </>
                }
            >
                <form
                    id="reference-form"
                    className={styles.form}
                    onSubmit={saveRecord}
                    noValidate
                >
                    <Input
                        label="Name"
                        value={form.name}
                        required
                        error={errors.name}
                        onChange={event => {
                            updateField(
                                "name",
                                event.target.value
                            );
                        }}
                    />

                    <Input
                        label="Email"
                        type="email"
                        value={form.email}
                        required
                        error={errors.email}
                        onChange={event => {
                            updateField(
                                "email",
                                event.target.value
                            );
                        }}
                    />

                    <Select
                        label="Status"
                        options={STATUS_OPTIONS}
                        value={form.status}
                        required
                        onChange={event => {
                            const value = event.target.value;

                            if (
                                value === "ACTIVE" ||
                                value === "PENDING" ||
                                value === "INACTIVE"
                            ) {
                                updateField("status", value);
                            }
                        }}
                    />

                    <Textarea
                        label="Description"
                        value={form.description}
                        required
                        error={errors.description}
                        onChange={event => {
                            updateField(
                                "description",
                                event.target.value
                            );
                        }}
                    />
                </form>
            </Modal>

            <ConfirmDialog
                key={deleteTarget?.id ?? "closed"}
                open={deleteTarget !== null}
                title="Delete record"
                description={
                    `Are you sure you want to delete ${deleteTarget?.name ?? "this record"}?`
                }
                confirmLabel="Delete record"
                onConfirm={removeRecord}
                onClose={() => {
                    setDeleteTarget(null);
                }}
            />
        </main>
    );
}