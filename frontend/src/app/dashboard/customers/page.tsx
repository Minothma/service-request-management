'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  Users,
  UserPlus,
  Search,
  LoaderCircle,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
} from 'lucide-react';

import { useWorkspace } from '@/components/workspace-shell';

// ========================================================
// 01. Customer types
// ========================================================

interface Contact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  isPrimary: boolean;
}

interface Customer {
  id: string;
  ref: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
  contacts: Contact[];

  _count: {
    locations: number;
  };
}

interface CustomerResponse {
  data: Customer[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface DuplicateMatch {
  contactId: string;
  contactName: string;

  customer: {
    id: string;
    ref: string;
    name: string;
  };

  matchedFields: string[];
}

interface DuplicateResult {
  hasDuplicates: boolean;
  matches: DuplicateMatch[];
}

interface RegisterResponse {
  customer: Customer;
  duplicateWarnings: DuplicateResult;
}

interface CustomerForm {
  name: string;
  contactName: string;
  phone: string;
  email: string;
}

interface ListResult {
  key: string;
  data?: CustomerResponse;
  error?: string;
}

const emptyForm: CustomerForm = {
  name: '',
  contactName: '',
  phone: '',
  email: '',
};

// ========================================================
// 02. API helper
// ========================================================

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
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

  const data = await response.json();

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message ?? 'Operation failed';

    throw new ApiError(
      message,
      response.status,
    );
  }

  return data as T;
}

const inputClass =
  'w-full rounded-lg border border-slate-200 ' +
  'bg-white px-3.5 py-3 text-sm outline-none ' +
  'focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

// ========================================================
// 03. Customer page
// ========================================================

export default function CustomersPage() {
  const user = useWorkspace();
  const router = useRouter();

  const canRegister =
    user.role === 'INTAKE_STAFF';

  const canView =
    user.role !== 'TECHNICIAN';

  const [draftSearch, setDraftSearch] =
    useState('');

  const [search, setSearch] =
    useState('');

  const [page, setPage] =
    useState(1);

  const [refresh, setRefresh] =
    useState(0);

  const [result, setResult] =
    useState<ListResult | null>(null);

  const [showForm, setShowForm] =
    useState(false);

  const [form, setForm] =
    useState<CustomerForm>(emptyForm);

  const [saving, setSaving] =
    useState(false);

  const [duplicateWarning, setDuplicateWarning] =
    useState<DuplicateResult | null>(null);

  const [formError, setFormError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const params = new URLSearchParams({
    page: String(page),
    limit: '10',
  });

  if (search) {
    params.set('search', search);
  }

  const queryString = params.toString();

  const listKey =
    `${queryString}:${refresh}`;

  const loading =
    result?.key !== listKey;

  const customers =
    loading ? undefined : result?.data;

  const listError =
    loading ? undefined : result?.error;

  // ========================================================
  // 04. Load customer directory
  // ========================================================

  useEffect(() => {
    if (!canView) {
      return;
    }

    const controller = new AbortController();

    async function loadCustomers() {
      try {
        const data =
          await apiRequest<CustomerResponse>(
            `customers?${queryString}`,
            {
              signal: controller.signal,
            },
          );

        setResult({
          key: listKey,
          data,
        });
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          router.replace('/');
          return;
        }

        setResult({
          key: listKey,

          error:
            error instanceof Error
              ? error.message
              : 'Unable to load customers.',
        });
      }
    }

    void loadCustomers();

    return () => controller.abort();

  }, [canView, queryString, listKey, router]);

  // ========================================================
  // 05. Search customers
  // ========================================================

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setPage(1);
    setSearch(draftSearch.trim());
  }

  // ========================================================
  // 06. Update registration form
  // ========================================================

  function updateField(
    field: keyof CustomerForm,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setDuplicateWarning(null);
    setFormError('');
  }

  function openRegistration() {
    setForm(emptyForm);
    setFormError('');
    setSuccess('');
    setDuplicateWarning(null);
    setShowForm(true);
  }

  // ========================================================
  // 07. Register customer with duplicate detection
  // ========================================================

  async function handleRegister(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving || !canRegister) {
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      // Check possible duplicate contacts before saving

      if (!duplicateWarning?.hasDuplicates) {
        const duplicates =
          await apiRequest<DuplicateResult>(
            'customers/check-duplicates',
            {
              method: 'POST',

              body: JSON.stringify({
                phone: form.phone,
                email: form.email,
              }),
            },
          );

        if (duplicates.hasDuplicates) {
          setDuplicateWarning(duplicates);
          return;
        }
      }

      // Persist customer and primary contact

      const created =
        await apiRequest<RegisterResponse>(
          'customers',
          {
            method: 'POST',

            body: JSON.stringify({
              name: form.name.trim(),

              contactName:
                form.contactName.trim() ||
                undefined,

              phone: form.phone,
              email: form.email,
            }),
          },
        );

      const warning =
        created.duplicateWarnings.hasDuplicates
          ? ' Possible duplicate contacts were detected.'
          : '';

      setSuccess(
        `${created.customer.ref} registered successfully.${warning}`,
      );

      setShowForm(false);
      setForm(emptyForm);
      setDuplicateWarning(null);

      setDraftSearch('');
      setSearch('');
      setPage(1);

      setRefresh((value) => value + 1);

    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401
      ) {
        router.replace('/');
        return;
      }

      setFormError(
        error instanceof Error
          ? error.message
          : 'Customer registration failed.',
      );

    } finally {
      setSaving(false);
    }
  }

  // ========================================================
  // 08. Role restriction
  // ========================================================

  if (!canView) {
    return (
      <div className="rounded-xl border border-red-200
        bg-red-50 p-6 text-red-700">

        You do not have permission to access customers.

      </div>
    );
  }

  // ========================================================
  // 09. Customer management UI
  // ========================================================

  return (
    <div className="mx-auto max-w-[1600px]">

      {/* Page header */}

      <div className="mb-7 flex flex-wrap
        items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold
            tracking-tight text-slate-900">

            Customers

          </h1>

          <p className="mt-1 text-sm text-slate-500">

            {customers
              ? `${customers.pagination.total} registered customers`
              : 'Customer directory'}

          </p>

        </div>

        {canRegister && (
          <button
            onClick={openRegistration}
            disabled={showForm}
            className="flex items-center gap-2 rounded-lg
              bg-blue-600 px-4 py-3 text-sm font-semibold
              text-white hover:bg-blue-700
              disabled:opacity-50"
          >
            <UserPlus size={18} />

            Register customer

          </button>
        )}

      </div>

      {/* Registration confirmation */}

      {success && (
        <div
          role="status"
          className="mb-5 flex items-center gap-3
            rounded-lg border border-emerald-200
            bg-emerald-50 p-4 text-sm text-emerald-700"
        >

          <CircleCheck size={20} />

          {success}

        </div>
      )}

      {/* Customer registration form */}

      {showForm && canRegister && (

        <section className="mb-7 rounded-xl
          border border-slate-200 bg-white p-6
          shadow-sm">

          <div className="mb-6 flex items-center
            justify-between">

            <h2 className="text-xl font-semibold">

              Register customer

            </h2>

            <button
              onClick={() => setShowForm(false)}
              disabled={saving}
              aria-label="Close registration form"
              className="rounded-lg p-2
                text-slate-500 hover:bg-slate-100"
            >

              <X size={20} />

            </button>

          </div>

          <form onSubmit={handleRegister}>

            <div className="grid gap-5 md:grid-cols-2">

              {/* Customer name */}

              <div>

                <label
                  htmlFor="customer-name"
                  className="mb-2 block text-sm
                    font-medium text-slate-700"
                >

                  Customer name

                </label>

                <input
                  id="customer-name"
                  value={form.name}
                  onChange={(event) =>
                    updateField(
                      'name',
                      event.target.value,
                    )
                  }
                  placeholder="Customer or organisation name"
                  required
                  disabled={saving}
                  className={inputClass}
                />

              </div>

              {/* Contact name */}

              <div>

                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm
                    font-medium text-slate-700"
                >

                  Contact name (optional)

                </label>

                <input
                  id="contact-name"
                  value={form.contactName}
                  onChange={(event) =>
                    updateField(
                      'contactName',
                      event.target.value,
                    )
                  }
                  placeholder="Primary contact name"
                  disabled={saving}
                  className={inputClass}
                />

              </div>

              {/* Phone number */}

              <div>

                <label
                  htmlFor="contact-phone"
                  className="mb-2 block text-sm
                    font-medium text-slate-700"
                >

                  Phone number

                </label>

                <input
                  id="contact-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    updateField(
                      'phone',
                      event.target.value,
                    )
                  }
                  placeholder="+94..."
                  required
                  disabled={saving}
                  className={inputClass}
                />

              </div>

              {/* Email address */}

              <div>

                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm
                    font-medium text-slate-700"
                >

                  Email address

                </label>

                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    updateField(
                      'email',
                      event.target.value,
                    )
                  }
                  placeholder="customer@example.com"
                  required
                  disabled={saving}
                  className={inputClass}
                />

              </div>

            </div>

            {/* Possible duplicate customer warning */}

            {duplicateWarning?.hasDuplicates && (

              <div
                role="alert"
                className="mt-5 rounded-lg border
                  border-amber-200 bg-amber-50
                  p-4 text-sm text-amber-900"
              >

                <div className="flex items-center gap-2
                  font-semibold">

                  <AlertTriangle size={19} />

                  Possible duplicate contacts detected

                </div>

                <p className="mt-2">

                  Review the matching customers before
                  registering a new record.

                </p>

                <ul className="mt-3 space-y-2">

                  {duplicateWarning.matches.map((match) => (

                    <li
                      key={match.contactId}
                      className="rounded-md bg-white/70 p-3"
                    >

                      <p className="font-semibold">

                        {match.customer.ref}
                        {' — '}
                        {match.customer.name}

                      </p>

                      <p className="mt-1 text-xs">

                        Matching fields:{' '}
                        {match.matchedFields.join(', ')}

                      </p>

                    </li>

                  ))}

                </ul>

              </div>

            )}

            {/* Form error */}

            {formError && (

              <div
                role="alert"
                className="mt-5 rounded-lg bg-red-50
                  p-4 text-sm text-red-700"
              >

                {formError}

              </div>

            )}

            {/* Registration buttons */}

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
                className="rounded-lg border
                  border-slate-200 px-4 py-2.5 text-sm
                  font-medium hover:bg-slate-50"
              >

                Cancel

              </button>

              <button
                type="submit"
                disabled={saving}
                className={`flex items-center gap-2 rounded-lg
                  px-5 py-2.5 text-sm font-semibold
                  text-white disabled:opacity-50
                  ${
                    duplicateWarning?.hasDuplicates
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >

                {saving && (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                )}

                {saving
                  ? 'Processing...'
                  : duplicateWarning?.hasDuplicates
                    ? 'Register anyway'
                    : 'Register customer'}

              </button>

            </div>

          </form>

        </section>

      )}

      {/* ================================================= */}
      {/* 10. Customer directory                            */}
      {/* ================================================= */}

      <section className="overflow-hidden rounded-xl
        border border-slate-200 bg-white shadow-sm">

        {/* Search toolbar */}

        <div className="border-b border-slate-200 p-5">

          <form
            onSubmit={handleSearch}
            className="flex flex-wrap gap-3"
          >

            <div className="relative min-w-48 flex-1">

              <Search
                size={18}
                className="absolute left-3 top-3.5
                  text-slate-400"
              />

              <input
                value={draftSearch}
                onChange={(event) =>
                  setDraftSearch(event.target.value)
                }
                placeholder="Search customers by name, reference or contact"
                aria-label="Search customers"
                className={`${inputClass} pl-10`}
              />

            </div>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-3
                text-sm font-semibold text-white
                hover:bg-blue-700"
            >

              Search

            </button>

            <button
              type="button"
              onClick={() => {
                setDraftSearch('');
                setSearch('');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200
                px-4 py-3 text-sm font-medium"
            >

              Clear

            </button>

          </form>

        </div>

        {/* Loading state */}

        {loading && (

          <div className="flex items-center justify-center
            gap-3 p-16 text-slate-500">

            <LoaderCircle
              size={22}
              className="animate-spin text-blue-600"
            />

            Loading customers...

          </div>

        )}

        {/* Error state */}

        {listError && (

          <div
            role="alert"
            className="m-5 rounded-lg
              bg-red-50 p-4 text-sm text-red-700"
          >

            {listError}

          </div>

        )}

        {/* Customer table */}

        {customers && (

          <>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[850px]
                text-left text-sm">

                <thead className="border-b border-slate-200
                  bg-slate-50 text-xs text-slate-500">

                  <tr>

                    {[
                      'Customer',
                      'Phone number',
                      'Email address',
                      'Locations',
                      'Status',
                    ].map((heading) => (

                      <th
                        key={heading}
                        scope="col"
                        className="px-5 py-4 font-semibold"
                      >

                        {heading}

                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {customers.data.map((customer) => {

                    const primary =
                      customer.contacts.find(
                        (contact) => contact.isPrimary,
                      );

                    return (

                      <tr
                        key={customer.id}
                        className="hover:bg-slate-50"
                      >

                        {/* Customer name and reference link */}

                        <td className="px-5 py-5">

                          <div className="flex items-center gap-3">

                            <div className="rounded-xl
                              bg-blue-50 p-3 text-blue-600">

                              <Users size={20} />

                            </div>

                            <Link
                              href={`/dashboard/customers/${customer.id}`}
                              className="group block rounded-sm
                                focus-visible:outline-2
                                focus-visible:outline-blue-600"
                            >

                              <span className="block font-semibold
                                group-hover:text-blue-700">

                                {customer.name}

                              </span>

                              <span className="mt-1 block text-xs
                                text-blue-700 group-hover:underline">

                                {customer.ref}

                              </span>

                            </Link>

                          </div>

                        </td>

                        {/* Primary contact phone */}

                        <td className="px-5 py-5 text-slate-600">

                          {primary?.phone ?? '—'}

                        </td>

                        {/* Primary contact email */}

                        <td className="px-5 py-5 text-slate-600">

                          {primary?.email ?? '—'}

                        </td>

                        {/* Number of service locations */}

                        <td className="px-5 py-5">

                          {customer._count.locations}

                        </td>

                        {/* Customer status */}

                        <td className="px-5 py-5">

                          <span
                            className={`rounded-full
                              px-3 py-1 text-xs font-semibold
                              ${
                                customer.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                          >

                            {customer.status}

                          </span>

                        </td>

                      </tr>

                    );

                  })}

                  {/* Empty customer directory */}

                  {customers.data.length === 0 && (

                    <tr>

                      <td
                        colSpan={5}
                        className="px-5 py-16 text-center
                          text-slate-500"
                      >

                        No matching customers found.

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            {/* ================================================= */}
            {/* 11. Pagination                                    */}
            {/* ================================================= */}

            <footer className="flex items-center
              justify-between border-t border-slate-200
              p-5">

              <span className="text-sm text-slate-500">

                {customers.pagination.total} customers

              </span>

              <div className="flex items-center gap-3">

                {/* Previous page */}

                <button
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((value) => value - 1)
                  }
                  className="rounded-lg border
                    border-slate-200 p-2 disabled:opacity-40"
                >

                  <ChevronLeft size={18} />

                </button>

                {/* Current page */}

                <span className="text-sm">

                  Page {page} of{' '}

                  {Math.max(
                    customers.pagination.totalPages,
                    1,
                  )}

                </span>

                {/* Next page */}

                <button
                  aria-label="Next page"
                  disabled={
                    page >= customers.pagination.totalPages
                  }
                  onClick={() =>
                    setPage((value) => value + 1)
                  }
                  className="rounded-lg border
                    border-slate-200 p-2 disabled:opacity-40"
                >

                  <ChevronRight size={18} />

                </button>

              </div>

            </footer>

          </>

        )}

      </section>

    </div>
  );
}