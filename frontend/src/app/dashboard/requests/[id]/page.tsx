'use client';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import Link from 'next/link';

import {
  useParams,
  useRouter,
} from 'next/navigation';

import {
  ArrowLeft,
  ClipboardList,
  Clock3,
  UserRound,
  MapPin,
  History,
  Pencil,
  UserPlus,
  MessageSquare,
  CircleCheck,
  AlertTriangle,
  LoaderCircle,
  RefreshCw,
  X,
  Archive,
} from 'lucide-react';

import {
  useWorkspace,
  roleLabels,
} from '@/components/workspace-shell';

import type {
  UserRole,
} from '@/components/workspace-shell';

// ========================================================
// 01. Types
// ========================================================

type Status =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'RESOLVED'
  | 'CLOSED';

type Priority =
  | 'LOW'
  | 'NORMAL'
  | 'URGENT';

type Action =
  | 'edit'
  | 'triage'
  | 'assign'
  | 'reassign'
  | 'progress'
  | 'resolve'
  | 'close';

interface Person {
  id: string;
  name: string;
}

interface RequestEvent {
  id: string;
  sequence: number;
  type: string;
  fromStatus: Status | null;
  toStatus: Status | null;
  notes: string | null;
  metadata: unknown;
  occurredAt: string;

  actor: Person & {
    role: UserRole;
  };

  previousTechnician?: Person | null;
  newTechnician?: Person | null;
}

interface ServiceRequest {
  id: string;
  reference: string;
  category: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  version: number;
  createdAt: string;
  dueAt: string;
  updatedAt: string;
  overdue: boolean;
  assignedTechnicianId: string | null;

  resolvedAt: string | null;
  closedAt: string | null;
  resolutionNotes: string | null;

  customer: {
    id: string;
    ref: string;
    name: string;
    status: string;
  };

  serviceLocation: {
    id: string;
    label: string;
    address: string;
  };

  createdBy: Person;
  assignedTechnician: Person | null;

  events: RequestEvent[];
}

interface RequestResult {
  key: string;
  data?: ServiceRequest;
  error?: string;
}

interface TechnicianResult {
  key: string;
  data?: Person[];
  error?: string;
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
      : data?.message ?? 'Unable to complete the request.';

    throw new ApiError(
      message,
      response.status,
    );
  }

  return data as T;
}

// ========================================================
// 03. Appearance and formatters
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

const eventLabels: Record<string, string> = {
  CREATED: 'Request created',
  UPDATED: 'Request details updated',
  STATUS_CHANGED: 'Status changed',
  ASSIGNED: 'Technician assigned',
  REASSIGNED: 'Technician reassigned',
  PROGRESS_RECORDED: 'Progress recorded',
  RESOLVED: 'Request resolved',
  CLOSED: 'Request closed',
};

const actionLabels: Record<Action, string> = {
  edit: 'Edit request',
  triage: 'Mark as triaged',
  assign: 'Assign technician',
  reassign: 'Reassign technician',
  progress: 'Record progress',
  resolve: 'Resolve request',
  close: 'Close request',
};

const actionIcons = {
  edit: Pencil,
  triage: ClipboardList,
  assign: UserPlus,
  reassign: UserPlus,
  progress: MessageSquare,
  resolve: CircleCheck,
  close: Archive,
};

const inputClass =
  'mt-2 w-full rounded-lg border border-slate-200 ' +
  'bg-white px-4 py-3 text-sm outline-none ' +
  'focus:border-blue-500 focus:ring-2 ' +
  'focus:ring-blue-100 disabled:opacity-50';

const primaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg bg-blue-600 px-4 py-3 text-sm ' +
  'font-semibold text-white hover:bg-blue-700 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 ' +
  'rounded-lg border border-slate-200 bg-white ' +
  'px-4 py-3 text-sm font-medium text-slate-700 ' +
  'hover:bg-slate-50 disabled:opacity-50';

function formatDate(value: string | null) {
  if (!value) {
    return 'Not recorded';
  }

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function StatusBadge({
  status,
}: {
  status: Status;
}) {
  return (
    <span
      className={`inline-flex rounded-full
        px-3 py-1 text-xs font-semibold
        ${statusStyles[status]}`}
    >

      {status}

    </span>
  );
}

function PriorityBadge({
  priority,
}: {
  priority: Priority;
}) {
  return (
    <span
      className={`inline-flex rounded-full
        px-3 py-1 text-xs font-semibold
        ${priorityStyles[priority]}`}
    >

      {priority}

    </span>
  );
}

// ========================================================
// 04. Determine permitted lifecycle actions
// ========================================================

function getAvailableActions(
  request: ServiceRequest,
  role: UserRole,
  userId: string,
): Action[] {

  if (request.status === 'CLOSED') {
    return [];
  }

  if (role === 'INTAKE_STAFF') {
    if (request.status === 'NEW') {
      return ['edit', 'triage'];
    }

    if (request.status === 'TRIAGED') {
      return ['edit'];
    }
  }

  if (role === 'COORDINATOR') {
    if (request.status === 'TRIAGED') {
      return ['assign'];
    }

    if (request.status === 'ASSIGNED') {
      return ['reassign'];
    }

    if (request.status === 'RESOLVED') {
      return ['close'];
    }
  }

  if (
    role === 'TECHNICIAN' &&
    request.status === 'ASSIGNED' &&
    request.assignedTechnicianId === userId
  ) {
    return ['progress', 'resolve'];
  }

  return [];
}

// ========================================================
// 05. Page entry
// ========================================================

export default function RequestDetailsPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <RequestDetails
      key={id}
      id={id}
    />
  );
}

// ========================================================
// 06. Request details component
// ========================================================

function RequestDetails({
  id,
}: {
  id: string;
}) {

  const user = useWorkspace();

  const router = useRouter();

  const [refresh, setRefresh] =
    useState(0);

  const [result, setResult] =
    useState<RequestResult | null>(null);

  const [technicianResult, setTechnicianResult] =
    useState<TechnicianResult | null>(null);

  const [action, setAction] =
    useState<Action | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const inProgress = useRef(false);

  const requestKey =
    `${id}:${refresh}`;

  const loading =
    result?.key !== requestKey;

  const request =
    loading ? undefined : result?.data;

  const loadError =
    loading ? undefined : result?.error;

  // ========================================================
  // 07. Load request and event history
  // ========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadRequest() {
      try {
        const data = await apiRequest<ServiceRequest>(
          `requests/${id}`,
          {
            signal: controller.signal,
          },
        );

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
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

        setResult({
          key: requestKey,

          error:
            err instanceof Error
              ? err.message
              : 'Unable to load service request.',
        });
      }
    }

    void loadRequest();

    return () => controller.abort();

  }, [id, requestKey, router]);

  // ========================================================
  // 08. Load eligible technicians for coordinator
  // ========================================================

  const canAssign =
    user.role === 'COORDINATOR' &&
    (
      request?.status === 'TRIAGED' ||
      request?.status === 'ASSIGNED'
    );

  const technicianKey =
    `${id}:${refresh}:technicians`;

  useEffect(() => {
    if (!canAssign) {
      return;
    }

    const controller = new AbortController();

    async function loadTechnicians() {
      try {
        const data = await apiRequest<Person[]>(
          'users/technicians',
          {
            signal: controller.signal,
          },
        );

        if (!controller.signal.aborted) {
          setTechnicianResult({
            key: technicianKey,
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

        setTechnicianResult({
          key: technicianKey,

          error:
            err instanceof Error
              ? err.message
              : 'Unable to load technicians.',
        });
      }
    }

    void loadTechnicians();

    return () => controller.abort();

  }, [canAssign, technicianKey, router]);

  const techniciansLoading =
    canAssign &&
    technicianResult?.key !== technicianKey;

  const technicians =
    technicianResult?.key === technicianKey
      ? technicianResult.data ?? []
      : [];

  const technicianError =
    technicianResult?.key === technicianKey
      ? technicianResult.error
      : '';

  const availableActions = request
    ? getAvailableActions(
        request,
        user.role,
        user.id,
      )
    : [];

  const eligibleTechnicians =
    technicians.filter(
      (technician) =>
        action !== 'reassign' ||
        technician.id !== request?.assignedTechnicianId,
    );

  // ========================================================
  // 09. Action form controls
  // ========================================================

  function openAction(nextAction: Action) {
    if (!availableActions.includes(nextAction)) {
      return;
    }

    setAction(nextAction);
    setError('');
    setSuccess('');
  }

  function refreshRequest() {
    setAction(null);
    setError('');
    setSuccess('');
    setRefresh((value) => value + 1);
  }

  // ========================================================
  // 10. Submit lifecycle action
  // ========================================================

  async function handleAction(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !request ||
      !action ||
      inProgress.current ||
      !availableActions.includes(action)
    ) {
      return;
    }

    const form = new FormData(event.currentTarget);

    const formValue = (name: string) =>
      String(form.get(name) ?? '').trim();

    const notes = formValue('notes');

    let endpoint = `requests/${id}/status`;

    let method = 'PATCH';

    let body: Record<string, string | number> = {
      version: request.version,
    };

    let confirmation = '';

    setError('');
    setSuccess('');

    // --------------------------------------------------------
    // 10.1 Correct request details
    // --------------------------------------------------------

    if (action === 'edit') {
      endpoint = `requests/${id}`;

      const category = formValue('category');
      const title = formValue('title');
      const description = formValue('description');
      const priority = formValue('priority');

      if (!category || !title || !description) {
        setError(
          'Category, title and description are required.',
        );

        return;
      }

      if (category !== request.category) {
        body.category = category;
      }

      if (title !== request.title) {
        body.title = title;
      }

      if (description !== request.description) {
        body.description = description;
      }

      if (priority !== request.priority) {
        body.priority = priority;
      }

      if (Object.keys(body).length === 1) {
        setError('No changes were made.');
        return;
      }

      confirmation =
        'Request details updated successfully.';
    }

    // --------------------------------------------------------
    // 10.2 Triage request
    // --------------------------------------------------------

    if (action === 'triage') {
      body = {
        ...body,
        status: 'TRIAGED',
        ...(notes ? { notes } : {}),
      };

      confirmation =
        'Request marked as triaged.';
    }

    // --------------------------------------------------------
    // 10.3 Assign or reassign technician
    // --------------------------------------------------------

    if (
      action === 'assign' ||
      action === 'reassign'
    ) {
      const technicianId =
        formValue('technicianId');

      const validTechnician =
        eligibleTechnicians.some(
          (technician) =>
            technician.id === technicianId,
        );

      if (!validTechnician) {
        setError(
          'Select an eligible technician.',
        );

        return;
      }

      body = {
        ...body,
        status: 'ASSIGNED',
        assignedTechnicianId: technicianId,
        ...(notes ? { notes } : {}),
      };

      confirmation =
        action === 'assign'
          ? 'Technician assigned successfully.'
          : 'Technician reassigned successfully.';
    }

    // --------------------------------------------------------
    // 10.4 Record technician progress
    // --------------------------------------------------------

    if (action === 'progress') {
      if (!notes) {
        setError(
          'Progress notes are required.',
        );

        return;
      }

      endpoint =
        `requests/${id}/progress`;

      method = 'POST';

      body = {
        version: request.version,
        notes,
      };

      confirmation =
        'Progress recorded successfully.';
    }

    // --------------------------------------------------------
    // 10.5 Resolve request
    // --------------------------------------------------------

    if (action === 'resolve') {
      const resolutionNotes =
        formValue('resolutionNotes');

      if (!resolutionNotes) {
        setError(
          'Resolution notes are required.',
        );

        return;
      }

      body = {
        ...body,
        status: 'RESOLVED',
        resolutionNotes,
      };

      confirmation =
        'Request resolved successfully.';
    }

    // --------------------------------------------------------
    // 10.6 Close resolved request
    // --------------------------------------------------------

    if (action === 'close') {
      if (!notes) {
        setError(
          'Closure notes are required.',
        );

        return;
      }

      body = {
        ...body,
        status: 'CLOSED',
        notes,
      };

      confirmation =
        'Request closed successfully.';
    }

    // --------------------------------------------------------
    // 10.7 Send mutation to backend
    // --------------------------------------------------------

    inProgress.current = true;

    setSaving(true);

    try {
      await apiRequest<unknown>(
        endpoint,
        {
          method,
          body: JSON.stringify(body),
        },
      );

      setSuccess(confirmation);

      setAction(null);

      setRefresh((value) => value + 1);

    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 401
      ) {
        router.replace('/');
        return;
      }

      // Optimistic concurrency conflict:
      // reload the latest request before another action.

      if (
        err instanceof ApiError &&
        err.status === 409
      ) {
        setAction(null);

        setError(
          `${err.message}. The latest request details have been requested. Review before trying again.`,
        );

        setRefresh((value) => value + 1);

        return;
      }

      // A network/server failure may have occurred after saving.

      if (
        !(err instanceof ApiError) ||
        err.status >= 500
      ) {
        setAction(null);

        setError(
          'Unable to confirm the action. Check the latest request status and event history before retrying.',
        );

        setRefresh((value) => value + 1);

        return;
      }

      setError(err.message);

    } finally {
      inProgress.current = false;
      setSaving(false);
    }
  }

  // ========================================================
  // 11. Loading and unavailable request states
  // ========================================================

  if (loading) {
    return (
      <div className="flex min-h-64 items-center
        justify-center gap-3 text-slate-500">

        <LoaderCircle
          size={26}
          className="animate-spin text-blue-600"
        />

        Loading request details...

      </div>
    );
  }

  if (!request) {
    return (
      <div className="space-y-5">

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2
            text-sm font-medium text-blue-600"
        >

          <ArrowLeft size={18} />

          Back to service requests

        </Link>

        <div
          role="alert"
          className="rounded-xl border border-red-200
            bg-red-50 p-6 text-red-700"
        >

          {loadError ?? 'Service request not available.'}

          <button
            onClick={refreshRequest}
            className="mt-4 block text-sm
              font-semibold underline"
          >

            Try again

          </button>

        </div>

      </div>
    );
  }

  const events = [...request.events].sort(
    (first, second) =>
      first.sequence - second.sequence,
  );

  const isAssignmentAction =
    action === 'assign' ||
    action === 'reassign';

  // ========================================================
  // 12. Request details user interface
  // ========================================================

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">

      {/* Back navigation and refresh */}

      <div className="flex flex-wrap
        items-center justify-between gap-3">

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2
            text-sm font-medium text-blue-600
            hover:text-blue-800"
        >

          <ArrowLeft size={18} />

          Back to service requests

        </Link>

        <button
          onClick={refreshRequest}
          disabled={saving}
          className={secondaryButton}
        >

          <RefreshCw size={16} />

          Refresh

        </button>

      </div>

      {/* Request heading */}

      <div>

        <p className="font-semibold text-blue-600">

          {request.reference}

        </p>

        <h1 className="mt-2 text-3xl
          font-bold text-slate-900">

          {request.title}

        </h1>

        <div className="mt-3 flex flex-wrap
          items-center gap-2">

          <StatusBadge status={request.status} />

          <PriorityBadge priority={request.priority} />

          {request.overdue && (

            <span className="rounded-full bg-red-50
              px-3 py-1 text-xs font-semibold text-red-700">

              Overdue

            </span>

          )}

        </div>

      </div>

      {/* Success and error notifications */}

      {success && (

        <div
          role="status"
          className="flex items-center gap-3
            rounded-xl border border-emerald-200
            bg-emerald-50 p-4 text-sm text-emerald-700"
        >

          <CircleCheck size={20} />

          {success}

        </div>

      )}

      {error && (

        <div
          role="alert"
          className="flex items-start gap-3
            rounded-xl border border-red-200
            bg-red-50 p-4 text-sm text-red-700"
        >

          <AlertTriangle size={20} />

          {error}

        </div>

      )}

      {/* Request and customer information */}

      <div className="grid gap-6 lg:grid-cols-2">

        <section className="rounded-xl border
          border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2
            text-lg font-semibold">

            <ClipboardList
              size={22}
              className="text-blue-600"
            />

            Request information

          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <div>

              <dt className="text-slate-500">
                Category
              </dt>

              <dd className="mt-1 font-medium">
                {request.category}
              </dd>

            </div>

            <div>

              <dt className="text-slate-500">
                Description
              </dt>

              <dd className="mt-1 whitespace-pre-line
                leading-6 text-slate-700">

                {request.description}

              </dd>

            </div>

            <div>

              <dt className="text-slate-500">
                Created by
              </dt>

              <dd className="mt-1 font-medium">

                {request.createdBy.name}

              </dd>

            </div>

          </dl>

        </section>

        <section className="rounded-xl border
          border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2
            text-lg font-semibold">

            <UserRound
              size={22}
              className="text-blue-600"
            />

            Customer and location

          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <div>

              <dt className="text-slate-500">
                Customer
              </dt>

              <dd className="mt-1 font-medium">

                {request.customer.name}

              </dd>

              {user.role !== 'TECHNICIAN' ? (

                <Link
                  href={`/dashboard/customers/${request.customer.id}`}
                  className="mt-1 inline-block
                    text-xs font-medium text-blue-600
                    hover:underline"
                >

                  {request.customer.ref}

                </Link>

              ) : (

                <p className="mt-1 text-xs text-slate-500">

                  {request.customer.ref}

                </p>

              )}

            </div>

            <div>

              <dt className="text-slate-500">
                Service location
              </dt>

              <dd className="mt-2 flex
                items-start gap-2">

                <MapPin
                  size={19}
                  className="shrink-0 text-blue-600"
                />

                <div>

                  <p className="font-medium">

                    {request.serviceLocation.label}

                  </p>

                  <p className="mt-1 whitespace-pre-line
                    text-slate-600">

                    {request.serviceLocation.address}

                  </p>

                </div>

              </dd>

            </div>

          </dl>

        </section>

      </div>

      {/* SLA and assignment */}

      <div className="grid gap-6 lg:grid-cols-2">

        <section className="rounded-xl border
          border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2
            text-lg font-semibold">

            <Clock3
              size={22}
              className="text-blue-600"
            />

            SLA and timestamps

          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <div>

              <dt className="text-slate-500">
                Created time (UTC)
              </dt>

              <dd className="mt-1 font-medium">

                {formatDate(request.createdAt)}

              </dd>

            </div>

            <div>

              <dt className="text-slate-500">
                Due time (UTC)
              </dt>

              <dd className={`mt-1 font-semibold
                ${request.overdue
                  ? 'text-red-700'
                  : 'text-slate-900'}`}>

                {formatDate(request.dueAt)}

              </dd>

            </div>

            {request.resolvedAt && (

              <div>

                <dt className="text-slate-500">
                  Resolved time (UTC)
                </dt>

                <dd className="mt-1 font-medium">

                  {formatDate(request.resolvedAt)}

                </dd>

              </div>

            )}

            {request.closedAt && (

              <div>

                <dt className="text-slate-500">
                  Closed time (UTC)
                </dt>

                <dd className="mt-1 font-medium">

                  {formatDate(request.closedAt)}

                </dd>

              </div>

            )}

          </dl>

        </section>

        <section className="rounded-xl border
          border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="flex items-center gap-2
            text-lg font-semibold">

            <UserRound
              size={22}
              className="text-blue-600"
            />

            Assignment and resolution

          </h2>

          <dl className="mt-5 space-y-4 text-sm">

            <div>

              <dt className="text-slate-500">
                Assigned technician
              </dt>

              <dd className="mt-1 font-medium">

                {request.assignedTechnician?.name
                  ?? 'Not assigned'}

              </dd>

            </div>

            {request.resolutionNotes && (

              <div>

                <dt className="text-slate-500">
                  Resolution notes
                </dt>

                <dd className="mt-1 whitespace-pre-line
                  leading-6 text-slate-700">

                  {request.resolutionNotes}

                </dd>

              </div>

            )}

            <div>

              <dt className="text-slate-500">
                Current version
              </dt>

              <dd className="mt-1 font-medium">

                {request.version}

              </dd>

            </div>

          </dl>

        </section>

      </div>

      {/* ================================================= */}
      {/* 13. Role-based lifecycle actions                   */}
      {/* ================================================= */}

      <section className="rounded-xl border
        border-slate-200 bg-white p-6 shadow-sm">

        <h2 className="text-lg font-semibold">

          Request actions

        </h2>

        {availableActions.length === 0 ? (

          <p className="mt-3 text-sm text-slate-500">

            {request.status === 'CLOSED'
              ? 'This request is closed. Its details and history are read-only.'
              : 'No lifecycle actions are available for your role at the current status.'}

          </p>

        ) : (

          <div className="mt-4 flex flex-wrap gap-3">

            {availableActions.map((item) => {
              const Icon = actionIcons[item];

              return (

                <button
                  key={item}
                  onClick={() => openAction(item)}
                  disabled={saving || action !== null}
                  className={
                    item === 'edit' ||
                    item === 'progress' ||
                    item === 'reassign'
                      ? secondaryButton
                      : primaryButton
                  }
                >

                  <Icon size={18} />

                  {actionLabels[item]}

                </button>

              );
            })}

          </div>

        )}

        {/* Selected action form */}

        {action &&
          availableActions.includes(action) && (

            <form
              key={`${action}:${request.version}`}
              onSubmit={handleAction}
              className="mt-6 rounded-xl border
                border-slate-200 bg-slate-50 p-5"
            >

              <div className="flex items-center
                justify-between gap-3">

                <h3 className="font-semibold
                  text-slate-900">

                  {actionLabels[action]}

                </h3>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setAction(null)}
                  aria-label="Close action form"
                  className="text-slate-500"
                >

                  <X size={21} />

                </button>

              </div>

              <fieldset
                disabled={saving}
                className="mt-5 space-y-5"
              >

                {/* Edit request fields */}

                {action === 'edit' && (

                  <div className="grid gap-5
                    md:grid-cols-2">

                    <label className="text-sm
                      font-medium text-slate-700">

                      Category

                      <input
                        name="category"
                        defaultValue={request.category}
                        className={inputClass}
                        required
                      />

                    </label>

                    <label className="text-sm
                      font-medium text-slate-700">

                      Priority

                      <select
                        name="priority"
                        defaultValue={request.priority}
                        className={inputClass}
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

                    <label className="text-sm
                      font-medium text-slate-700
                      md:col-span-2">

                      Request title

                      <input
                        name="title"
                        defaultValue={request.title}
                        className={inputClass}
                        required
                      />

                    </label>

                    <label className="text-sm
                      font-medium text-slate-700
                      md:col-span-2">

                      Description

                      <textarea
                        name="description"
                        defaultValue={request.description}
                        rows={4}
                        className={inputClass}
                        required
                      />

                    </label>

                    <p className="text-xs
                      text-slate-500 md:col-span-2">

                      Changing priority recalculates the SLA
                      deadline from the original creation time.

                    </p>

                  </div>

                )}

                {/* Technician assignment */}

                {isAssignmentAction && (

                  <div>

                    <label className="block text-sm
                      font-medium text-slate-700">

                      Technician

                      <select
                        name="technicianId"
                        className={inputClass}
                        defaultValue=""
                        disabled={
                          techniciansLoading ||
                          Boolean(technicianError)
                        }
                        required
                      >

                        <option value="">

                          {techniciansLoading
                            ? 'Loading technicians...'
                            : 'Select technician'}

                        </option>

                        {eligibleTechnicians.map(
                          (technician) => (

                            <option
                              key={technician.id}
                              value={technician.id}
                            >

                              {technician.name}

                            </option>

                          ),
                        )}

                      </select>

                    </label>

                    {technicianError && (

                      <p className="mt-3 text-sm
                        text-red-600">

                        {technicianError}

                      </p>

                    )}

                    {!techniciansLoading &&
                      !technicianError &&
                      eligibleTechnicians.length === 0 && (

                        <p className="mt-3 text-sm
                          text-slate-500">

                          No eligible technicians available.

                        </p>

                      )}

                  </div>

                )}

                {/* Resolution notes */}

                {action === 'resolve' && (

                  <label className="block text-sm
                    font-medium text-slate-700">

                    Resolution notes

                    <textarea
                      name="resolutionNotes"
                      rows={4}
                      required
                      placeholder="Describe how the issue was resolved"
                      className={inputClass}
                    />

                  </label>

                )}

                {/* Common action notes */}

                {action !== 'edit' &&
                  action !== 'resolve' && (

                    <label className="block text-sm
                      font-medium text-slate-700">

                      {action === 'progress'
                        ? 'Progress notes'
                        : action === 'close'
                          ? 'Closure notes'
                          : 'Notes (optional)'}

                      <textarea
                        name="notes"
                        rows={4}
                        required={
                          action === 'progress' ||
                          action === 'close'
                        }
                        placeholder="Enter relevant action notes"
                        className={inputClass}
                      />

                    </label>

                  )}

              </fieldset>

              <div className="mt-5 flex flex-wrap
                justify-end gap-3">

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setAction(null)}
                  className={secondaryButton}
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    (
                      isAssignmentAction &&
                      (
                        techniciansLoading ||
                        Boolean(technicianError) ||
                        eligibleTechnicians.length === 0
                      )
                    )
                  }
                  className={primaryButton}
                >

                  {saving && (

                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  )}

                  {saving
                    ? 'Saving...'
                    : action === 'edit'
                      ? 'Save changes'
                      : actionLabels[action]}

                </button>

              </div>

            </form>

          )}

      </section>

      {/* ================================================= */}
      {/* 14. Request event history                          */}
      {/* ================================================= */}

      <section className="rounded-xl border
        border-slate-200 bg-white p-6 shadow-sm">

        <div className="flex items-center
          justify-between gap-3">

          <div>

            <h2 className="flex items-center gap-2
              text-lg font-semibold">

              <History
                size={22}
                className="text-blue-600"
              />

              Event history

            </h2>

            <p className="mt-1 text-sm text-slate-500">

              {events.length} recorded events

            </p>

          </div>

        </div>

        {events.length === 0 ? (

          <p className="mt-5 text-sm text-slate-500">

            No recorded events available.

          </p>

        ) : (

          <ol className="mt-6 border-l
            border-slate-200 pl-6">

            {events.map((event) => (

              <li
                key={event.id}
                className="relative pb-7 last:pb-0"
              >

                <span className="absolute -left-[29px]
                  top-2 h-2.5 w-2.5 rounded-full
                  bg-blue-600 ring-4 ring-blue-100"
                />

                <article className="rounded-xl border
                  border-slate-200 p-4">

                  <div className="flex flex-wrap
                    items-start justify-between gap-2">

                    <div>

                      <p className="font-semibold
                        text-slate-900">

                        {eventLabels[event.type]
                          ?? event.type}

                      </p>

                      <p className="mt-1 text-xs
                        text-slate-500">

                        Event #{event.sequence}
                        {' · '}
                        {event.actor.name}
                        {' · '}
                        {roleLabels[event.actor.role]
                          ?? event.actor.role}

                      </p>

                    </div>

                    <time
                      dateTime={event.occurredAt}
                      className="text-xs text-slate-500"
                    >

                      {formatDate(event.occurredAt)} UTC

                    </time>

                  </div>

                  {/* Status transition */}

                  {(event.fromStatus ||
                    event.toStatus) && (

                      <div className="mt-3 flex flex-wrap
                        items-center gap-2 text-xs">

                        {event.fromStatus && (

                          <StatusBadge
                            status={event.fromStatus}
                          />

                        )}

                        {event.toStatus && (

                          <>

                            {event.fromStatus && (
                              <span>→</span>
                            )}

                            <StatusBadge
                              status={event.toStatus}
                            />

                          </>

                        )}

                      </div>

                    )}

                  {/* Assignment changes */}

                  {(event.previousTechnician ||
                    event.newTechnician) && (

                      <div className="mt-3 text-sm
                        text-slate-600">

                        {event.previousTechnician && (

                          <p>

                            Previous technician:{' '}
                            {event.previousTechnician.name}

                          </p>

                        )}

                        {event.newTechnician && (

                          <p>

                            New technician:{' '}
                            {event.newTechnician.name}

                          </p>

                        )}

                      </div>

                    )}

                  {/* Event notes */}

                  {event.notes && (

                    <p className="mt-3 whitespace-pre-line
                      rounded-lg bg-slate-50 p-3
                      text-sm leading-6 text-slate-700">

                      {event.notes}

                    </p>

                  )}

                  {/* Additional audit information */}

                  {event.metadata != null && (

                    <details className="mt-3">

                      <summary className="cursor-pointer
                        text-xs font-medium text-blue-600">

                        View detailed audit information

                      </summary>

                      <pre className="mt-2 overflow-auto
                        rounded-lg bg-slate-50 p-3
                        text-xs text-slate-700">

                        {JSON.stringify(
                          event.metadata,
                          null,
                          2,
                        )}

                      </pre>

                    </details>

                  )}

                </article>

              </li>

            ))}

          </ol>

        )}

      </section>

    </div>
  );
}