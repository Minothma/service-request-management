'use client';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import {
  ArrowLeft,
  ClipboardList,
  MapPin,
  Users,
  Clock3,
  Search,
  LoaderCircle,
  AlertTriangle,
  CircleCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { useWorkspace } from '@/components/workspace-shell';

// ========================================================
// 01. Types
// ========================================================

type Priority = 'LOW' | 'NORMAL' | 'URGENT';

interface Customer {
  id: string;
  ref: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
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

interface ServiceLocation {
  id: string;
  customerId: string;
  label: string;
  address: string;
}

interface CreatedRequest {
  id: string;
  reference: string;
  title: string;
  status: string;
  priority: Priority;
  createdAt: string;
  dueAt: string;
}

interface CreateRequestResponse {
  request: CreatedRequest;
  replayed: boolean;
}

interface CustomerResult {
  key: string;
  data?: CustomerResponse;
  error?: string;
}

interface LocationResult {
  customerId: string;
  data?: ServiceLocation[];
  error?: string;
}

const slaHours: Record<Priority, number> = {
  URGENT: 4,
  NORMAL: 24,
  LOW: 72,
};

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
      : data?.message ?? 'Unable to complete the request.';

    throw new ApiError(
      message,
      response.status,
    );
  }

  return data as T;
}

// ========================================================
// 03. Styles
// ========================================================

const inputClass =
  'mt-2 w-full rounded-lg border border-slate-200 ' +
  'bg-white px-4 py-3 text-sm outline-none ' +
  'focus:border-blue-500 focus:ring-2 ' +
  'focus:ring-blue-100 disabled:bg-slate-100';

const primaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg bg-blue-600 px-5 py-3 text-sm ' +
  'font-semibold text-white hover:bg-blue-700 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg border border-slate-200 bg-white ' +
  'px-4 py-3 text-sm font-medium text-slate-700 ' +
  'hover:bg-slate-50 disabled:opacity-40';

// ========================================================
// 04. Format UTC date
// ========================================================

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(value));
}

// ========================================================
// 05. Role restriction
// ========================================================

export default function NewRequestPage() {
  const user = useWorkspace();

  if (user.role !== 'INTAKE_STAFF') {
    return (
      <div className="rounded-xl border border-red-200
        bg-red-50 p-6 text-red-700">

        Only intake staff can create service requests.

        <Link
          href="/dashboard"
          className="mt-4 block text-sm
            font-semibold underline"
        >
          Back to service requests
        </Link>

      </div>
    );
  }

  return <RequestForm />;
}

// ========================================================
// 06. Service request form
// ========================================================

function RequestForm() {
  const router = useRouter();

  const [draftSearch, setDraftSearch] =
    useState('');

  const [search, setSearch] =
    useState('');

  const [page, setPage] =
    useState(1);

  const [customerResult, setCustomerResult] =
    useState<CustomerResult | null>(null);

  const [customerId, setCustomerId] =
    useState('');

  const [locationResult, setLocationResult] =
    useState<LocationResult | null>(null);

  const [locationId, setLocationId] =
    useState('');

  const [category, setCategory] =
    useState('');

  const [title, setTitle] =
    useState('');

  const [description, setDescription] =
    useState('');

  const [priority, setPriority] =
    useState<Priority>('NORMAL');

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const [created, setCreated] =
    useState<CreateRequestResponse | null>(null);

  // Retain the same client request ID for an unchanged
  // submission when retrying a failed request.

  const submissionIds = useRef(
    new Map<string, string>(),
  );

  const submissionInProgress = useRef(false);

  // ========================================================
  // 07. Customer query
  // ========================================================

  const params = new URLSearchParams({
    page: String(page),
    limit: '20',
  });

  if (search) {
    params.set('search', search);
  }

  const queryString = params.toString();

  const customersLoading =
    customerResult?.key !== queryString;

  const customersResponse =
    customersLoading
      ? undefined
      : customerResult?.data;

  const customerError =
    customersLoading
      ? undefined
      : customerResult?.error;

  const activeCustomers =
    customersResponse?.data.filter(
      (customer) => customer.status === 'ACTIVE',
    ) ?? [];

  const selectedCustomer =
    activeCustomers.find(
      (customer) => customer.id === customerId,
    );

  // ========================================================
  // 08. Load customer directory
  // ========================================================

  useEffect(() => {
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

        if (!controller.signal.aborted) {
          setCustomerResult({
            key: queryString,
            data,
          });
        }

      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          router.replace('/');
          return;
        }

        setCustomerResult({
          key: queryString,

          error:
            err instanceof Error
              ? err.message
              : 'Unable to load customers.',
        });
      }
    }

    void loadCustomers();

    return () => controller.abort();

  }, [queryString, router]);

  // ========================================================
  // 09. Load only selected customer's service locations
  // ========================================================

  useEffect(() => {
    if (!customerId) {
      return;
    }

    const controller = new AbortController();

    async function loadLocations() {
      try {
        const data =
          await apiRequest<ServiceLocation[]>(
            `customers/${customerId}/locations`,
            {
              signal: controller.signal,
            },
          );

        if (!controller.signal.aborted) {
          setLocationResult({
            customerId,
            data,
          });
        }

      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          router.replace('/');
          return;
        }

        setLocationResult({
          customerId,

          error:
            err instanceof Error
              ? err.message
              : 'Unable to load service locations.',
        });
      }
    }

    void loadLocations();

    return () => controller.abort();

  }, [customerId, router]);

  const locationsLoading =
    Boolean(customerId) &&
    locationResult?.customerId !== customerId;

  const locations =
    locationResult?.customerId === customerId
      ? locationResult.data ?? []
      : [];

  const locationError =
    locationResult?.customerId === customerId
      ? locationResult.error
      : '';

  const selectedLocation = locations.find(
    (location) =>
      location.id === locationId &&
      location.customerId === customerId,
  );

  // ========================================================
  // 10. Customer selection
  // ========================================================

  function changeCustomer(id: string) {
    setCustomerId(id);

    // Reset the old service location when changing customer.
    setLocationId('');
    setLocationResult(null);

    setError('');
  }

  function handleCustomerSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    changeCustomer('');
    setSearch(draftSearch.trim());
    setPage(1);
  }

  function changePage(nextPage: number) {
    changeCustomer('');
    setPage(nextPage);
  }

  // ========================================================
  // 11. Submit service request
  // ========================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submissionInProgress.current || created) {
      return;
    }

    setError('');

    if (!selectedCustomer || !selectedLocation) {
      setError(
        'Select a valid customer and service location.',
      );

      return;
    }

    if (
      !category.trim() ||
      !title.trim() ||
      !description.trim()
    ) {
      setError(
        'Category, title and description are required.',
      );

      return;
    }

    const payload = {
      customerId,
      serviceLocationId: locationId,
      category: category.trim(),
      title: title.trim(),
      description: description.trim(),
      priority,
    };

    // Keep a stable identifier for the same request payload.

    const fingerprint = JSON.stringify(payload);

    let clientRequestId =
      submissionIds.current.get(fingerprint);

    if (!clientRequestId) {
      clientRequestId = crypto.randomUUID();

      submissionIds.current.set(
        fingerprint,
        clientRequestId,
      );
    }

    submissionInProgress.current = true;

    setSaving(true);

    try {
      const result =
        await apiRequest<CreateRequestResponse>(
          'requests',
          {
            method: 'POST',

            body: JSON.stringify({
              clientRequestId,
              ...payload,
            }),
          },
        );

      setCreated(result);

    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 401
      ) {
        router.replace('/');
        return;
      }

      if (
        !(err instanceof ApiError) ||
        err.status >= 500
      ) {
        setError(
          'Unable to confirm submission. Retry with the same details to avoid creating a duplicate request.',
        );

        return;
      }

      setError(err.message);

    } finally {
      submissionInProgress.current = false;

      setSaving(false);
    }
  }

  // ========================================================
  // 12. Successful submission
  // ========================================================

  if (created) {
    const request = created.request;

    return (
      <div className="mx-auto max-w-3xl">

        <section className="rounded-2xl border
          border-slate-200 bg-white p-8 shadow-sm">

          <div className="mx-auto flex h-16 w-16
            items-center justify-center rounded-full
            bg-emerald-100 text-emerald-600">

            <CircleCheck size={34} />

          </div>

          <h1 className="mt-5 text-center
            text-2xl font-bold text-slate-900">

            {created.replayed
              ? 'Request already registered'
              : 'Service request created'}

          </h1>

          <p className="mt-2 text-center
            text-sm text-slate-500">

            {created.replayed
              ? 'The existing request has been returned without creating a duplicate.'
              : 'Your service request has been registered successfully.'}

          </p>

          <div className="mt-7 space-y-5 rounded-xl
            bg-slate-50 p-6">

            <div>
              <p className="text-sm text-slate-500">
                Request reference
              </p>

              <p className="mt-1 text-2xl
                font-bold text-blue-600">

                {request.reference}

              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Request title
              </p>

              <p className="mt-1 font-semibold">
                {request.title}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500">
                  Status
                </p>

                <p className="mt-1 font-semibold">
                  {request.status}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Priority
                </p>

                <p className="mt-1 font-semibold">
                  {request.priority}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Created time (UTC)
                </p>

                <p className="mt-1 text-sm font-medium">
                  {formatDate(request.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Due time (UTC)
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {formatDate(request.dueAt)}
                </p>
              </div>

            </div>

          </div>

          <div className="mt-6 flex justify-center">

            <Link
              href="/dashboard"
              className={primaryButton}
            >

              <ClipboardList size={18} />

              Back to service requests

            </Link>

          </div>

        </section>

      </div>
    );
  }

  // ========================================================
  // 13. Request creation UI
  // ========================================================

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Navigation */}

      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2
          text-sm font-medium text-blue-600
          hover:text-blue-800"
      >

        <ArrowLeft size={18} />

        Back to service requests

      </Link>

      {/* Page heading */}

      <div>

        <h1 className="text-3xl font-bold text-slate-900">

          New service request

        </h1>

        <p className="mt-1 text-sm text-slate-500">

          Register a service request for an existing customer.

        </p>

      </div>

      {/* Customer and location section */}

      <section className="rounded-xl border
        border-slate-200 bg-white p-6 shadow-sm">

        <h2 className="flex items-center gap-2
          text-lg font-semibold text-slate-900">

          <Users size={22} className="text-blue-600" />

          Customer and service location

        </h2>

        {/* Customer search */}

        <form
          onSubmit={handleCustomerSearch}
          className="mt-5 flex flex-wrap gap-3"
        >

          <div className="relative min-w-48 flex-1">

            <Search
              size={18}
              className="absolute left-3 top-5
                text-slate-400"
            />

            <input
              value={draftSearch}
              onChange={(event) =>
                setDraftSearch(event.target.value)
              }
              disabled={saving}
              placeholder="Search customer name or reference"
              aria-label="Search customers"
              className={`${inputClass} pl-10`}
            />

          </div>

          <button
            type="submit"
            disabled={saving}
            className={`${primaryButton} mt-2`}
          >

            Search

          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setDraftSearch('');
              setSearch('');
              setPage(1);
              changeCustomer('');
            }}
            className={`${secondaryButton} mt-2`}
          >

            Clear

          </button>

        </form>

        {customerError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600"
          >

            {customerError}

          </p>
        )}

        {/* Customer selection */}

        <label className="mt-5 block text-sm font-medium
          text-slate-700">

          Customer

          <select
            value={customerId}
            onChange={(event) =>
              changeCustomer(event.target.value)
            }
            disabled={saving || customersLoading}
            className={inputClass}
            required
          >

            <option value="">

              {customersLoading
                ? 'Loading customers...'
                : 'Select an active customer'}

            </option>

            {activeCustomers.map((customer) => (

              <option
                key={customer.id}
                value={customer.id}
              >

                {customer.ref} — {customer.name}

              </option>

            ))}

          </select>

        </label>

        {!customersLoading &&
          !customerError &&
          activeCustomers.length === 0 && (

            <p className="mt-3 text-sm text-slate-500">

              No active customers found on this page.

            </p>

          )}

        {/* Customer pagination */}

        {customersResponse && (
          <div className="mt-3 flex flex-wrap
            items-center justify-between gap-3">

            <Link
              href="/dashboard/customers"
              className="text-sm font-medium text-blue-600
                hover:underline"
            >

              Manage customers

            </Link>

            <div className="flex items-center gap-3">

              <button
                type="button"
                aria-label="Previous customer page"
                disabled={saving || page <= 1}
                onClick={() => changePage(page - 1)}
                className={secondaryButton}
              >

                <ChevronLeft size={16} />

              </button>

              <span className="text-xs text-slate-500">

                Page {page} of{' '}

                {Math.max(
                  customersResponse.pagination.totalPages,
                  1,
                )}

              </span>

              <button
                type="button"
                aria-label="Next customer page"
                disabled={
                  saving ||
                  page >=
                    customersResponse.pagination.totalPages
                }
                onClick={() => changePage(page + 1)}
                className={secondaryButton}
              >

                <ChevronRight size={16} />

              </button>

            </div>

          </div>
        )}

        {/* Service location selection */}

        <label className="mt-5 block text-sm
          font-medium text-slate-700">

          Service location

          <select
            value={locationId}
            onChange={(event) =>
              setLocationId(event.target.value)
            }
            disabled={
              saving ||
              !customerId ||
              locationsLoading ||
              Boolean(locationError)
            }
            className={inputClass}
            required
          >

            <option value="">

              {!customerId
                ? 'Select a customer first'
                : locationsLoading
                  ? 'Loading locations...'
                  : 'Select a service location'}

            </option>

            {locations.map((location) => (

              <option
                key={location.id}
                value={location.id}
              >

                {location.label}

              </option>

            ))}

          </select>

        </label>

        {locationError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600"
          >

            {locationError}

          </p>
        )}

        {customerId &&
          !locationsLoading &&
          !locationError &&
          locations.length === 0 && (

            <div className="mt-4 rounded-lg
              bg-amber-50 p-4 text-sm text-amber-800">

              This customer has no registered service locations.

              <Link
                href={`/dashboard/customers/${customerId}`}
                className="mt-2 block font-semibold underline"
              >

                Add a service location

              </Link>

            </div>

          )}

        {selectedLocation && (

          <div className="mt-4 flex items-start
            gap-3 rounded-xl bg-blue-50 p-4">

            <MapPin
              size={22}
              className="text-blue-600"
            />

            <div>

              <p className="font-semibold text-slate-800">

                {selectedLocation.label}

              </p>

              <p className="mt-1 whitespace-pre-line
                text-sm text-slate-600">

                {selectedLocation.address}

              </p>

            </div>

          </div>

        )}

      </section>

      {/* Request details form */}

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        <section className="rounded-xl border
          border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2
            text-lg font-semibold text-slate-900">

            <ClipboardList
              size={22}
              className="text-blue-600"
            />

            Request details

          </h2>

          <fieldset
            disabled={saving}
            className="mt-5 grid gap-5 md:grid-cols-2"
          >

            {/* Category */}

            <label className="text-sm font-medium
              text-slate-700">

              Category

              <input
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
                placeholder="e.g. Equipment Maintenance"
                className={inputClass}
                required
              />

            </label>

            {/* Priority */}

            <label className="text-sm font-medium
              text-slate-700">

              Priority

              <select
                value={priority}
                onChange={(event) =>
                  setPriority(
                    event.target.value as Priority,
                  )
                }
                className={inputClass}
                required
              >

                <option value="LOW">
                  Low — 72 hours
                </option>

                <option value="NORMAL">
                  Normal — 24 hours
                </option>

                <option value="URGENT">
                  Urgent — 4 hours
                </option>

              </select>

            </label>

            {/* Request title */}

            <label className="text-sm font-medium
              text-slate-700 md:col-span-2">

              Request title

              <input
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Enter a short request title"
                className={inputClass}
                required
              />

            </label>

            {/* Description */}

            <label className="text-sm font-medium
              text-slate-700 md:col-span-2">

              Description

              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Describe the reported issue and service required"
                rows={5}
                className={inputClass}
                required
              />

            </label>

          </fieldset>

          {/* SLA information */}

          <div className="mt-5 flex items-start gap-3
            rounded-xl border border-blue-100
            bg-blue-50 p-4">

            <Clock3
              size={22}
              className="text-blue-600"
            />

            <div>

              <p className="text-sm font-semibold
                text-blue-800">

                SLA target: {slaHours[priority]} hours

              </p>

              <p className="mt-1 text-xs text-blue-700">

                The actual deadline is calculated by the server
                from the request creation time.

              </p>

            </div>

          </div>

        </section>

        {/* Submission error */}

        {error && (

          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl
              border border-red-200 bg-red-50
              p-4 text-sm text-red-700"
          >

            <AlertTriangle size={20} />

            {error}

          </div>

        )}

        {/* Form actions */}

        <div className="flex flex-wrap
          items-center justify-end gap-3">

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            disabled={saving}
            className={secondaryButton}
          >

            Cancel

          </button>

          <button
            type="submit"
            disabled={
              saving ||
              customersLoading ||
              locationsLoading ||
              !selectedCustomer ||
              !selectedLocation
            }
            className={primaryButton}
          >

            {saving ? (

              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />

                Creating request...
              </>

            ) : (

              <>
                <ClipboardList size={18} />

                Create service request
              </>

            )}

          </button>

        </div>

      </form>

    </div>
  );
}