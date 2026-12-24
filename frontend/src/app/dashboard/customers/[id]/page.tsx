'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import {
  ArrowLeft,
  UserRound,
  MapPin,
  Plus,
  Pencil,
  Phone,
  Mail,
  LoaderCircle,
  AlertTriangle,
  CircleCheck,
  X,
} from 'lucide-react';

import { useWorkspace } from '@/components/workspace-shell';

// ========================================================
// 01. Types
// ========================================================

type CustomerStatus = 'ACTIVE' | 'INACTIVE';

interface Contact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  isPrimary: boolean;
  serviceLocationId: string | null;
}

interface ServiceLocation {
  id: string;
  customerId: string;
  label: string;
  address: string;
}

interface Customer {
  id: string;
  ref: string;
  name: string;
  status: CustomerStatus;
  createdAt: string;
  updatedAt: string;
  contacts: Contact[];
  locations: ServiceLocation[];
}

interface DuplicateWarnings {
  hasDuplicates: boolean;
  matches: {
    contactId: string;
    contactName: string;
    customer: {
      id: string;
      ref: string;
      name: string;
    };
    matchedFields: string[];
  }[];
}

interface UpdateCustomerResponse {
  customer: Customer;
  duplicateWarnings: DuplicateWarnings;
}

interface CreateLocationResponse {
  location: ServiceLocation & {
    contacts: Contact[];
  };

  duplicateWarnings: DuplicateWarnings;
}

// ========================================================
// 02. API helper
// ========================================================

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function apiRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `/api/backend/${path}`,
    {
      ...options,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    },
  );

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || 'Unable to complete the request';

    throw new ApiError(message, response.status);
  }

  return data as T;
}

// ========================================================
// 03. Reusable styles and components
// ========================================================

const inputClass =
  'mt-2 w-full rounded-lg border border-slate-200 ' +
  'bg-white px-4 py-3 text-sm outline-none ' +
  'focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const primaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg bg-blue-600 px-4 py-3 text-sm ' +
  'font-semibold text-white hover:bg-blue-700 ' +
  'disabled:opacity-50';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg border border-slate-200 bg-white ' +
  'px-4 py-3 text-sm text-slate-700 ' +
  'hover:bg-slate-50 disabled:opacity-50';

function Field({
  label,
  name,
  defaultValue = '',
  type = 'text',
  required = false,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}

      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        className={inputClass}
      />
    </label>
  );
}

function StatusBadge({
  status,
}: {
  status: CustomerStatus;
}) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        status === 'ACTIVE'
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  );
}

function DuplicateNotice({
  warnings,
}: {
  warnings: DuplicateWarnings | null;
}) {
  if (!warnings?.hasDuplicates) {
    return null;
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-center gap-2 font-semibold text-amber-800">
        <AlertTriangle size={20} />
        Possible duplicate contacts detected
      </div>

      <div className="mt-3 space-y-2">
        {warnings.matches.map((match) => (
          <div
            key={match.contactId}
            className="rounded-lg bg-white/70 p-3 text-sm text-amber-900"
          >
            <p className="font-semibold">
              {match.customer.ref} — {match.customer.name}
            </p>

            <p className="mt-1">
              Contact: {match.contactName}
            </p>

            <p className="mt-1">
              Matching fields: {match.matchedFields.join(', ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ========================================================
// 04. Page entry and role check
// ========================================================

export default function CustomerDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const user = useWorkspace();

  if (user.role === 'TECHNICIAN') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        You do not have permission to view customer records.

        <Link
          href="/dashboard"
          className="mt-4 block font-semibold underline"
        >
          Return to my work
        </Link>
      </div>
    );
  }

  return (
    <CustomerDetails
      key={id}
      id={id}
      canManage={user.role === 'INTAKE_STAFF'}
    />
  );
}

// ========================================================
// 05. Customer details component
// ========================================================

function CustomerDetails({
  id,
  canManage,
}: {
  id: string;
  canManage: boolean;
}) {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [saving, setSaving] = useState(false);

  const [mode, setMode] = useState<
    'edit' | 'location' | null
  >(null);

  const [warnings, setWarnings] =
    useState<DuplicateWarnings | null>(null);

  // Load customer details

  useEffect(() => {
    const controller = new AbortController();

    async function loadCustomer() {
      try {
        const data = await apiRequest<Customer>(
          `customers/${id}`,
          {
            signal: controller.signal,
          },
        );

        if (!controller.signal.aborted) {
          setCustomer(data);
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          router.replace('/');
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load customer details',
        );
      }
    }

    void loadCustomer();

    return () => controller.abort();
  }, [id, router]);

  function openForm(nextMode: 'edit' | 'location') {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setWarnings(null);
  }

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      router.replace('/');
      return;
    }

    setError(
      err instanceof Error
        ? err.message
        : 'Something went wrong',
    );
  }

  const primaryContact = customer?.contacts.find(
    (contact) => contact.isPrimary,
  );

  // ========================================================
  // 06. Update customer
  // ========================================================

  async function updateCustomer(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!customer || !canManage || saving) {
      return;
    }

    const form = new FormData(event.currentTarget);

    const name = String(form.get('name') ?? '').trim();

    const contactName = String(
      form.get('contactName') ?? '',
    ).trim();

    const phone = String(form.get('phone') ?? '').trim();

    const email = String(form.get('email') ?? '').trim();

    const status = String(
      form.get('status'),
    ) as CustomerStatus;

    const body: Record<string, string> = {};

    if (name !== customer.name) {
      body.name = name;
    }

    if (contactName !== (primaryContact?.name ?? '')) {
      body.contactName = contactName;
    }

    if (phone !== (primaryContact?.phone ?? '')) {
      body.phone = phone;
    }

    if (email !== (primaryContact?.email ?? '')) {
      body.email = email;
    }

    if (status !== customer.status) {
      body.status = status;
    }

    if (Object.keys(body).length === 0) {
      setMode(null);
      setSuccess('No changes were required.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');
    setWarnings(null);

    try {
      const result =
        await apiRequest<UpdateCustomerResponse>(
          `customers/${id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(body),
          },
        );

      setCustomer(result.customer);
      setWarnings(result.duplicateWarnings);
      setSuccess('Customer details updated successfully.');
      setMode(null);
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  }

  // ========================================================
  // 07. Create service location
  // ========================================================

  async function createLocation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !customer ||
      !canManage ||
      customer.status !== 'ACTIVE' ||
      saving
    ) {
      return;
    }

    const form = new FormData(event.currentTarget);

    const phone = String(
      form.get('phone') ?? '',
    ).trim();

    const email = String(
      form.get('email') ?? '',
    ).trim();

    if (!phone && !email) {
      setError(
        'Provide at least one phone number or email address.',
      );
      return;
    }

    const body = {
      label: String(form.get('label') ?? '').trim(),

      address: String(form.get('address') ?? '').trim(),

      contactName: String(
        form.get('contactName') ?? '',
      ).trim(),

      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
    };

    setSaving(true);
    setError('');
    setSuccess('');
    setWarnings(null);

    try {
      const result =
        await apiRequest<CreateLocationResponse>(
          `customers/${id}/locations`,
          {
            method: 'POST',
            body: JSON.stringify(body),
          },
        );

      setCustomer((previous) =>
        previous
          ? {
              ...previous,
              locations: [
                ...previous.locations,
                result.location,
              ],
              contacts: [
                ...previous.contacts,
                ...result.location.contacts,
              ],
            }
          : previous,
      );

      setWarnings(result.duplicateWarnings);
      setSuccess('Service location added successfully.');
      setMode(null);
    } catch (err) {
      handleError(err);
    } finally {
      setSaving(false);
    }
  }

  // ========================================================
  // 08. Loading and error states
  // ========================================================

  if (!customer) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        {error ? (
          <div className="text-center">
            <p className="text-red-600">{error}</p>

            <Link
              href="/dashboard/customers"
              className="mt-4 block text-sm font-semibold text-blue-600"
            >
              Back to customers
            </Link>
          </div>
        ) : (
          <LoaderCircle
            size={32}
            className="animate-spin text-blue-600"
            aria-label="Loading customer"
          />
        )}
      </div>
    );
  }

  const locations = [...customer.locations].sort(
    (first, second) =>
      first.label.localeCompare(second.label),
  );

  // ========================================================
  // 09. Page layout
  // ========================================================

  return (
    <div className="space-y-6">

      {/* Back navigation */}

      <Link
        href="/dashboard/customers"
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft size={18} />
        Back to customers
      </Link>

      {/* Customer header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <p className="text-sm font-semibold text-blue-600">
            {customer.ref}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-slate-900">
              {customer.name}
            </h1>

            <StatusBadge status={customer.status} />
          </div>
        </div>

        {canManage && (
          <button
            onClick={() => openForm('edit')}
            disabled={saving || mode !== null}
            className={secondaryButton}
          >
            <Pencil size={17} />
            Edit customer
          </button>
        )}
      </div>

      {/* Notifications */}

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertTriangle size={19} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CircleCheck size={19} />
          {success}
        </div>
      )}

      <DuplicateNotice warnings={warnings} />

      {/* Customer information */}

      <div className="grid gap-6 md:grid-cols-2">

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <UserRound size={20} className="text-blue-600" />
            Customer information
          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <div>
              <dt className="text-slate-500">
                Customer reference
              </dt>
              <dd className="mt-1 font-semibold">
                {customer.ref}
              </dd>
            </div>

            <div>
              <dt className="text-slate-500">
                Customer name
              </dt>
              <dd className="mt-1 font-semibold">
                {customer.name}
              </dd>
            </div>

            <div>
              <dt className="text-slate-500">
                Status
              </dt>
              <dd className="mt-2">
                <StatusBadge status={customer.status} />
              </dd>
            </div>

          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-semibold">
            Primary contact
          </h2>

          {primaryContact ? (
            <div className="mt-5 space-y-4 text-sm">

              <p className="font-semibold">
                {primaryContact.name}
              </p>

              <p className="flex items-center gap-2 text-slate-600">
                <Phone size={17} />
                {primaryContact.phone || 'Not provided'}
              </p>

              <p className="flex items-center gap-2 break-all text-slate-600">
                <Mail size={17} />
                {primaryContact.email || 'Not provided'}
              </p>

            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No primary contact available.
            </p>
          )}

        </section>
      </div>

      {/* Edit customer form */}

      {mode === 'edit' && canManage && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="flex items-center justify-between">

            <h2 className="text-xl font-semibold">
              Edit customer
            </h2>

            <button
              onClick={() => setMode(null)}
              disabled={saving}
              aria-label="Close edit form"
              className="text-slate-500"
            >
              <X size={21} />
            </button>

          </div>

          <form onSubmit={updateCustomer} className="mt-6">

            <fieldset
              disabled={saving}
              className="grid gap-5 md:grid-cols-2"
            >
              <Field
                label="Customer name"
                name="name"
                defaultValue={customer.name}
                required
              />

              <Field
                label="Contact name"
                name="contactName"
                defaultValue={primaryContact?.name ?? ''}
                required
              />

              <Field
                label="Phone number"
                name="phone"
                type="tel"
                defaultValue={primaryContact?.phone ?? ''}
                required
              />

              <Field
                label="Email address"
                name="email"
                type="email"
                defaultValue={primaryContact?.email ?? ''}
                required
              />

              <label className="text-sm font-medium text-slate-700">
                Customer status

                <select
                  name="status"
                  defaultValue={customer.status}
                  className={inputClass}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>

              </label>

            </fieldset>

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                onClick={() => setMode(null)}
                disabled={saving}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className={primaryButton}
              >
                {saving && (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                )}

                Save changes
              </button>

            </div>

          </form>
        </section>
      )}

      {/* Service locations */}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-semibold">
              Service locations
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {locations.length} registered locations
            </p>
          </div>

          {canManage && customer.status === 'ACTIVE' && (
            <button
              onClick={() => openForm('location')}
              disabled={saving || mode !== null}
              className={primaryButton}
            >
              <Plus size={18} />
              Add location
            </button>
          )}

        </div>

        {customer.status === 'INACTIVE' && canManage && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            New locations cannot be added to inactive customers.
          </p>
        )}

        {/* Add location form */}

        {mode === 'location' && canManage && (
          <form
            onSubmit={createLocation}
            className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5"
          >
            <h3 className="font-semibold">
              Add service location
            </h3>

            <fieldset
              disabled={saving}
              className="mt-5 grid gap-5 md:grid-cols-2"
            >

              <Field
                label="Location label"
                name="label"
                required
              />

              <Field
                label="Contact name"
                name="contactName"
                required
              />

              <label className="text-sm font-medium text-slate-700 md:col-span-2">
                Address

                <textarea
                  name="address"
                  rows={3}
                  required
                  className={inputClass}
                />
              </label>

              <Field
                label="Phone number"
                name="phone"
                type="tel"
              />

              <Field
                label="Email address"
                name="email"
                type="email"
              />

            </fieldset>

            <p className="mt-3 text-xs text-slate-500">
              At least one contact phone number or email address is required.
            </p>

            <div className="mt-5 flex justify-end gap-3">

              <button
                type="button"
                onClick={() => setMode(null)}
                disabled={saving}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className={primaryButton}
              >
                {saving && (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                )}

                Save location
              </button>

            </div>

          </form>
        )}

        {/* Location cards */}

        {locations.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-10 text-center">

            <MapPin
              size={32}
              className="mx-auto text-slate-400"
            />

            <p className="mt-3 font-medium text-slate-600">
              No service locations yet
            </p>

          </div>
        ) : (
          <div className="mt-6 grid gap-4 xl:grid-cols-2">

            {locations.map((location) => {
              const contacts = customer.contacts.filter(
                (contact) =>
                  contact.serviceLocationId === location.id,
              );

              return (
                <article
                  key={location.id}
                  className="rounded-xl border border-slate-200 p-5"
                >

                  <div className="flex items-start gap-3">

                    <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                      <MapPin size={22} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {location.label}
                      </h3>

                      <p className="mt-1 whitespace-pre-line text-sm text-slate-500">
                        {location.address}
                      </p>
                    </div>

                  </div>

                  <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">

                    {contacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="space-y-2 text-sm"
                      >

                        <p className="font-medium">
                          {contact.name}
                        </p>

                        {contact.phone && (
                          <p className="flex items-center gap-2 text-slate-600">
                            <Phone size={15} />
                            {contact.phone}
                          </p>
                        )}

                        {contact.email && (
                          <p className="flex items-center gap-2 break-all text-slate-600">
                            <Mail size={15} />
                            {contact.email}
                          </p>
                        )}

                      </div>
                    ))}

                    {contacts.length === 0 && (
                      <p className="text-sm text-slate-500">
                        No location contact available.
                      </p>
                    )}

                  </div>

                </article>
              );
            })}

          </div>
        )}

      </section>

    </div>
  );
}