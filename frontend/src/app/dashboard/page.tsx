'use client';

import {
  useEffect,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Inbox,
  Clock3,
  ClipboardCheck,
  CircleCheck,
  Archive,
  Plus,
} from 'lucide-react';

import { useWorkspace } from '@/components/workspace-shell';

// ========================================================
// 01. Queue data types
// ========================================================

type Status =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'RESOLVED'
  | 'CLOSED';

type Priority = 'LOW' | 'NORMAL' | 'URGENT';

interface ServiceRequest {
  id: string;
  reference: string;
  title: string;
  category: string;
  status: Status;
  priority: Priority;
  dueAt: string;
  overdue: boolean;

  customer: {
    id: string;
    ref: string;
    name: string;
  };

  serviceLocation: {
    id: string;
    label: string;
  };

  assignedTechnician: {
    id: string;
    name: string;
  } | null;
}

interface QueueResponse {
  data: ServiceRequest[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };

  statusCounts: Record<Status, number>;

  asOf: string;
}

interface QueueResult {
  key: string;
  data?: QueueResponse;
  error?: string;
}

// ========================================================
// 02. Status and priority appearance
// ========================================================

const statusStyles: Record<Status, string> = {
  NEW: 'bg-slate-100 text-slate-700',
  TRIAGED: 'bg-blue-50 text-blue-700',
  ASSIGNED: 'bg-violet-50 text-violet-700',
  RESOLVED: 'bg-amber-50 text-amber-700',
  CLOSED: 'bg-emerald-50 text-emerald-700',
};

const priorityStyles: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-600',
  NORMAL: 'bg-blue-50 text-blue-700',
  URGENT: 'bg-red-50 text-red-700',
};

const statusCards = [
  {
    status: 'NEW' as const,
    label: 'New',
    icon: Inbox,
    color: 'bg-slate-100 text-slate-600',
  },

  {
    status: 'TRIAGED' as const,
    label: 'Triaged',
    icon: Clock3,
    color: 'bg-blue-50 text-blue-600',
  },

  {
    status: 'ASSIGNED' as const,
    label: 'Assigned',
    icon: ClipboardCheck,
    color: 'bg-violet-50 text-violet-600',
  },

  {
    status: 'RESOLVED' as const,
    label: 'Resolved',
    icon: CircleCheck,
    color: 'bg-amber-50 text-amber-600',
  },

  {
    status: 'CLOSED' as const,
    label: 'Closed',
    icon: Archive,
    color: 'bg-emerald-50 text-emerald-600',
  },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(value));
}

const filterClass =
  'rounded-lg border border-slate-200 bg-white ' +
  'px-3 py-2.5 text-sm text-slate-700 outline-none ' +
  'focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

// ========================================================
// 03. Dashboard page
// ========================================================

export default function DashboardPage() {
  const user = useWorkspace();
  const router = useRouter();

  const canCreateRequest =
    user.role === 'INTAKE_STAFF';

  const [draftSearch, setDraftSearch] =
    useState('');

  const [search, setSearch] =
    useState('');

  const [priority, setPriority] =
    useState('');

  const [status, setStatus] =
    useState('');

  const [overdue, setOverdue] =
    useState('');

  const [page, setPage] =
    useState(1);

  const [limit, setLimit] =
    useState(10);

  const [refresh, setRefresh] =
    useState(0);

  const [result, setResult] =
    useState<QueueResult | null>(null);

  // ========================================================
  // 04. Build request query parameters
  // ========================================================

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) params.set('search', search);

  if (priority) params.set('priority', priority);

  if (status) params.set('status', status);

  if (overdue) params.set('overdue', overdue);

  const queryString = params.toString();

  const requestKey =
    `${queryString}:${refresh}`;

  const loading =
    result?.key !== requestKey;

  const queue = loading
    ? undefined
    : result?.data;

  const error = loading
    ? undefined
    : result?.error;

  // ========================================================
  // 05. Load actual request queue from Backend API
  // ========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadQueue() {
      try {
        const response = await fetch(
          `/api/backend/requests?${queryString}`,
          {
            cache: 'no-store',
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          router.replace('/');
          return;
        }

        const payload = await response.json();

        if (!response.ok) {
          throw new Error(
            payload.message ??
            'Unable to load requests.',
          );
        }

        setResult({
          key: requestKey,
          data: payload,
        });

      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,

            error:
              error instanceof Error
                ? error.message
                : 'Unable to load requests.',
          });
        }
      }
    }

    void loadQueue();

    return () => controller.abort();

  }, [queryString, requestKey, router]);

  // ========================================================
  // 06. Search and reset filters
  // ========================================================

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setPage(1);
    setSearch(draftSearch.trim());
  }

  function resetFilters() {
    setDraftSearch('');
    setSearch('');
    setPriority('');
    setStatus('');
    setOverdue('');
    setPage(1);
  }

  // ========================================================
  // 07. Dashboard user interface
  // ========================================================

  return (
    <div className="mx-auto max-w-[1600px]">

      {/* Page heading */}

      <div className="mb-7 flex flex-wrap
        items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold
            tracking-tight text-slate-900">

            {user.role === 'TECHNICIAN'
              ? 'My work'
              : 'Service requests'}

          </h1>

          <p className="mt-1 text-sm text-slate-500">

            {queue
              ? `${queue.pagination.total} matching requests`
              : 'Service request queue'}

          </p>

        </div>

        {/* Dashboard action buttons */}

        <div className="flex flex-wrap items-center gap-3">

          {/* Refresh button */}

          <button
            onClick={() =>
              setRefresh((value) => value + 1)
            }
            className="flex items-center gap-2 rounded-lg
              border border-slate-200 bg-white px-4 py-2.5
              text-sm font-medium hover:bg-slate-100"
          >

            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh

          </button>

          {/* Create request: Intake Staff only */}

          {canCreateRequest && (

            <Link
              href="/dashboard/requests/new"
              className="inline-flex items-center gap-2
                rounded-lg bg-blue-600 px-4 py-2.5
                text-sm font-semibold text-white
                hover:bg-blue-700"
            >

              <Plus size={19} />

              New request

            </Link>

          )}

        </div>

      </div>

      {/* ================================================= */}
      {/* 08. Dynamic status count cards                   */}
      {/* ================================================= */}

      <section className="mb-7 grid grid-cols-2
        gap-4 sm:grid-cols-3 xl:grid-cols-5">

        {statusCards.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.status}
              onClick={() => {
                setStatus(
                  status === item.status
                    ? ''
                    : item.status,
                );

                setPage(1);
              }}
              aria-pressed={status === item.status}
              className={`rounded-xl border bg-white
                p-4 text-left shadow-sm transition
                hover:border-blue-300
                ${
                  status === item.status
                    ? 'border-blue-500 ring-2 ring-blue-100'
                    : 'border-slate-200'
                }`}
            >

              <div className="flex items-center
                justify-between gap-2">

                <span className="text-sm font-medium
                  text-slate-500">

                  {item.label}

                </span>

                <div
                  className={`rounded-lg p-2 ${item.color}`}
                >

                  <Icon size={19} />

                </div>

              </div>

              <div className="mt-3 text-3xl
                font-bold text-slate-900">

                {queue?.statusCounts[item.status] ?? '—'}

              </div>

            </button>
          );
        })}

      </section>

      {/* ================================================= */}
      {/* 09. Main service request queue                   */}
      {/* ================================================= */}

      <section className="overflow-hidden rounded-xl
        border border-slate-200 bg-white shadow-sm">

        {/* Search and filters */}

        <div className="border-b border-slate-200 p-5">

          <form
            onSubmit={handleSearch}
            className="mb-4 flex flex-wrap gap-2"
          >

            <div className="relative min-w-48 flex-1">

              <Search
                size={18}
                className="absolute left-3 top-3
                  text-slate-400"
              />

              <input
                value={draftSearch}
                onChange={(event) =>
                  setDraftSearch(event.target.value)
                }
                placeholder="Search requests, customers or locations"
                aria-label="Search service requests"
                className={`${filterClass} w-full pl-10`}
              />

            </div>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5
                py-2.5 text-sm font-semibold text-white
                hover:bg-blue-700"
            >

              Search

            </button>

          </form>

          <div className="flex flex-wrap
            items-center gap-3">

            {/* Priority filter */}

            <select
              value={priority}
              aria-label="Filter by priority"
              onChange={(event) => {
                setPriority(event.target.value);
                setPage(1);
              }}
              className={filterClass}
            >

              <option value="">
                All priorities
              </option>

              <option value="URGENT">
                Urgent
              </option>

              <option value="NORMAL">
                Normal
              </option>

              <option value="LOW">
                Low
              </option>

            </select>

            {/* Status filter */}

            <select
              value={status}
              aria-label="Filter by status"
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={filterClass}
            >

              <option value="">
                All statuses
              </option>

              {statusCards.map((item) => (

                <option
                  key={item.status}
                  value={item.status}
                >

                  {item.label}

                </option>

              ))}

            </select>

            {/* Overdue filter */}

            <select
              value={overdue}
              aria-label="Filter by overdue status"
              onChange={(event) => {
                setOverdue(event.target.value);
                setPage(1);
              }}
              className={filterClass}
            >

              <option value="">
                All deadlines
              </option>

              <option value="true">
                Overdue
              </option>

              <option value="false">
                Not overdue
              </option>

            </select>

            {/* Reset filters */}

            <button
              onClick={resetFilters}
              className="px-2 text-sm font-medium
                text-blue-600 hover:underline"
            >

              Clear filters

            </button>

          </div>

        </div>

        {/* Loading state */}

        {loading && (

          <div className="flex items-center
            justify-center gap-3 p-16 text-slate-500">

            <LoaderCircle
              size={22}
              className="animate-spin text-blue-600"
            />

            Loading requests...

          </div>

        )}

        {/* Error state */}

        {error && (

          <div
            role="alert"
            className="m-5 rounded-lg
              bg-red-50 p-4 text-sm text-red-700"
          >

            {error}

          </div>

        )}

        {/* ================================================= */}
        {/* 10. Request table                                */}
        {/* ================================================= */}

        {queue && (

          <>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1100px]
                text-left text-sm">

                <thead className="border-b border-slate-200
                  bg-slate-50 text-xs text-slate-500">

                  <tr>

                    {[
                      'Request',
                      'Customer / Location',
                      'Priority',
                      'Assigned technician',
                      'Due time (UTC)',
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

                  {queue.data.map((request) => (

                    <tr
                      key={request.id}
                      className="hover:bg-slate-50"
                    >

                      {/* Clickable request reference and title */}

                      <td className="px-5 py-4">

                        <Link
                          href={`/dashboard/requests/${request.id}`}
                          className="group block rounded-sm
                            focus-visible:outline-2
                            focus-visible:outline-blue-600"
                        >

                          <span className="block font-semibold
                            text-blue-700 group-hover:underline">

                            {request.reference}

                          </span>

                          <span className="mt-1 block max-w-48
                            text-xs text-slate-600
                            group-hover:text-blue-700">

                            {request.title}

                          </span>

                        </Link>

                      </td>

                      {/* Customer and service location */}

                      <td className="px-5 py-4">

                        <p className="font-medium">

                          {request.customer.name}

                        </p>

                        <p className="mt-1 text-xs
                          text-slate-500">

                          {request.serviceLocation.label}

                        </p>

                      </td>

                      {/* Priority */}

                      <td className="px-5 py-4">

                        <span
                          className={`inline-flex rounded-full
                            px-2.5 py-1 text-xs font-semibold
                            ${priorityStyles[request.priority]}`}
                        >

                          {request.priority}

                        </span>

                      </td>

                      {/* Assigned technician */}

                      <td className="px-5 py-4
                        text-slate-600">

                        {request.assignedTechnician?.name
                          ?? 'Unassigned'}

                      </td>

                      {/* Due time and overdue indicator */}

                      <td className="px-5 py-4">

                        <p className="whitespace-nowrap
                          text-xs text-slate-700">

                          {formatDate(request.dueAt)}

                        </p>

                        {request.overdue && (

                          <span className="mt-1 inline-flex
                            rounded-full bg-red-50 px-2 py-1
                            text-xs font-semibold text-red-700">

                            Overdue

                          </span>

                        )}

                      </td>

                      {/* Lifecycle status */}

                      <td className="px-5 py-4">

                        <span
                          className={`inline-flex rounded-full
                            px-2.5 py-1 text-xs font-semibold
                            ${statusStyles[request.status]}`}
                        >

                          {request.status}

                        </span>

                      </td>

                    </tr>

                  ))}

                  {/* Empty queue */}

                  {queue.data.length === 0 && (

                    <tr>

                      <td
                        colSpan={6}
                        className="px-5 py-16 text-center
                          text-slate-500"
                      >

                        No matching requests found.

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            {/* ================================================= */}
            {/* 11. Pagination                                   */}
            {/* ================================================= */}

            <footer className="flex flex-wrap items-center
              justify-between gap-4 border-t
              border-slate-200 px-5 py-4">

              <div className="flex items-center gap-3">

                <span className="text-xs text-slate-500">

                  Rows per page

                </span>

                <select
                  aria-label="Rows per page"
                  value={limit}
                  onChange={(event) => {
                    setLimit(Number(event.target.value));
                    setPage(1);
                  }}
                  className={filterClass}
                >

                  <option value={5}>5</option>

                  <option value={10}>10</option>

                  <option value={20}>20</option>

                </select>

              </div>

              <div className="flex items-center gap-3">

                {/* Previous page */}

                <button
                  aria-label="Previous page"
                  disabled={
                    !queue.pagination.hasPreviousPage
                  }
                  onClick={() =>
                    setPage((value) => value - 1)
                  }
                  className="rounded-lg border
                    border-slate-200 p-2
                    hover:bg-slate-100 disabled:opacity-40"
                >

                  <ChevronLeft size={18} />

                </button>

                <span className="text-sm text-slate-600">

                  Page {queue.pagination.page} of{' '}

                  {Math.max(
                    queue.pagination.totalPages,
                    1,
                  )}

                </span>

                {/* Next page */}

                <button
                  aria-label="Next page"
                  disabled={
                    !queue.pagination.hasNextPage
                  }
                  onClick={() =>
                    setPage((value) => value + 1)
                  }
                  className="rounded-lg border
                    border-slate-200 p-2
                    hover:bg-slate-100 disabled:opacity-40"
                >

                  <ChevronRight size={18} />

                </button>

              </div>

            </footer>

          </>

        )}

      </section>

      {/* ================================================= */}
      {/* 12. SLA calculation timestamp                    */}
      {/* ================================================= */}

      {queue && (

        <p className="mt-4 text-right text-xs text-slate-500">

          SLA snapshot: {formatDate(queue.asOf)} UTC

        </p>

      )}

    </div>
  );
}