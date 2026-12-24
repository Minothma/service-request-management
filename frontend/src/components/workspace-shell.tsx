'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import Link from 'next/link';

import {
  useRouter,
  usePathname,
} from 'next/navigation';

import {
  Headset,
  ClipboardList,
  LogOut,
  LoaderCircle,
  UserRound,
  Users,
} from 'lucide-react';

// ========================================================
// 01. Authenticated user types
// ========================================================

export type UserRole =
  | 'INTAKE_STAFF'
  | 'COORDINATOR'
  | 'TECHNICIAN';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const roleLabels: Record<UserRole, string> = {
  INTAKE_STAFF: 'Intake Staff',
  COORDINATOR: 'Coordinator',
  TECHNICIAN: 'Technician',
};

// ========================================================
// 02. Workspace context
// ========================================================

const WorkspaceContext =
  createContext<AuthenticatedUser | null>(null);

export function useWorkspace() {
  const user = useContext(WorkspaceContext);

  if (!user) {
    throw new Error(
      'Workspace user is unavailable',
    );
  }

  return user;
}

// ========================================================
// 03. Workspace shell
// ========================================================

export default function WorkspaceShell({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] =
    useState<AuthenticatedUser | null>(null);

  const [error, setError] = useState('');

  const [loggingOut, setLoggingOut] =
    useState(false);

  // ========================================================
  // 04. Load authenticated user session
  // ========================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadSession() {
      try {
        const response = await fetch('/api/session', {
          cache: 'no-store',
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.replace('/');
          return;
        }

        if (!response.ok) {
          throw new Error('Session unavailable');
        }

        const data = await response.json();

        setUser(data.user);
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Unable to load your workspace.',
          );
        }
      }
    }

    void loadSession();

    return () => controller.abort();
  }, [router]);

  // ========================================================
  // 05. Handle user logout
  // ========================================================

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const response = await fetch('/api/session', {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Logout failed');
      }

      router.replace('/');
    } catch {
      setError(
        'Unable to sign out. Try again.',
      );

      setLoggingOut(false);
    }
  }

  // ========================================================
  // 06. Loading and error states
  // ========================================================

  if (!user) {
    return (
      <main className="flex min-h-screen
        items-center justify-center bg-slate-50">

        {error ? (
          <p className="text-red-600">
            {error}
          </p>
        ) : (
          <LoaderCircle
            size={32}
            className="animate-spin text-blue-600"
            aria-label="Loading workspace"
          />
        )}

      </main>
    );
  }

  // ========================================================
  // 07. Navigation permissions and active routes
  // ========================================================

  const canViewCustomers =
    user.role !== 'TECHNICIAN';

  const isCustomersActive =
    pathname.startsWith('/dashboard/customers');

  const isRequestsActive =
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/requests');

  const requestLabel =
    user.role === 'TECHNICIAN'
      ? 'My work'
      : 'Service requests';

  // ========================================================
  // 08. Workspace layout
  // ========================================================

  return (
    <WorkspaceContext.Provider value={user}>

      <div className="min-h-screen bg-slate-50">

        {/* Desktop sidebar */}

        <aside className="fixed inset-y-0 left-0
          hidden w-64 flex-col bg-slate-950
          text-white lg:flex">

          {/* Branding */}

          <div className="flex items-center gap-3
            px-6 py-7">

            <div className="rounded-xl bg-blue-600 p-2.5">
              <Headset size={23} />
            </div>

            <span className="text-xl font-bold">
              ServiceDesk
            </span>

          </div>

          {/* Desktop navigation */}

          <nav className="flex-1 space-y-1 px-4 pt-5">

            {/* Service requests */}

            <Link
              href="/dashboard"
              aria-current={
                isRequestsActive ? 'page' : undefined
              }
              className={`flex items-center gap-3
                rounded-lg px-4 py-3 text-sm
                font-medium transition
                ${
                  isRequestsActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
            >

              <ClipboardList size={19} />

              {requestLabel}

            </Link>

            {/* Customer management */}

            {canViewCustomers && (

              <Link
                href="/dashboard/customers"
                aria-current={
                  isCustomersActive ? 'page' : undefined
                }
                className={`flex items-center gap-3
                  rounded-lg px-4 py-3 text-sm
                  font-medium transition
                  ${
                    isCustomersActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
              >

                <Users size={19} />

                Customers

              </Link>

            )}

          </nav>

          {/* Logged-in user */}

          <div className="border-t border-slate-800 p-4">

            <div className="flex items-center gap-3">

              <div className="rounded-full
                bg-slate-800 p-2.5">

                <UserRound size={20} />

              </div>

              <div className="min-w-0">

                <p className="truncate text-sm font-semibold">
                  {user.name}
                </p>

                <p className="text-xs text-slate-400">
                  {roleLabels[user.role]}
                </p>

              </div>

            </div>

            {/* Desktop logout button */}

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-4 flex w-full items-center
                gap-3 rounded-lg px-3 py-2.5
                text-sm text-slate-300 hover:bg-slate-800
                disabled:opacity-50"
            >

              {loggingOut ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <LogOut size={18} />
              )}

              {loggingOut
                ? 'Signing out...'
                : 'Sign out'}

            </button>

          </div>

        </aside>

        {/* Main workspace */}

        <div className="lg:ml-64">

          {/* Header */}

          <header className="flex h-20 items-center
            justify-between border-b border-slate-200
            bg-white px-6">

            <div className="flex items-center gap-3">

              <Headset
                size={23}
                className="text-blue-600 lg:hidden"
              />

              <Link
                href="/dashboard"
                className="text-sm font-semibold
                  text-slate-700"
              >
                {roleLabels[user.role]} workspace
              </Link>

            </div>

            <div className="flex items-center gap-3">

              <div className="hidden text-right sm:block">

                <p className="text-sm font-semibold">
                  {user.name}
                </p>

                <p className="text-xs text-slate-500">
                  {user.email}
                </p>

              </div>

              <div className="rounded-full
                bg-blue-100 p-2.5 text-blue-700">

                <UserRound size={20} />

              </div>

              {/* Mobile logout button */}

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border
                  border-slate-200 p-2 text-slate-600
                  disabled:opacity-50 lg:hidden"
                aria-label="Sign out"
              >

                {loggingOut ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <LogOut size={18} />
                )}

              </button>

            </div>

          </header>

          {/* Mobile navigation */}

          <nav className="flex flex-wrap gap-2 border-b
            border-slate-200 bg-white px-5 py-3
            text-sm lg:hidden">

            <Link
              href="/dashboard"
              aria-current={
                isRequestsActive ? 'page' : undefined
              }
              className={`flex items-center gap-2
                rounded-lg px-3 py-2 font-medium
                ${
                  isRequestsActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
            >

              <ClipboardList size={17} />

              {requestLabel}

            </Link>

            {canViewCustomers && (

              <Link
                href="/dashboard/customers"
                aria-current={
                  isCustomersActive ? 'page' : undefined
                }
                className={`flex items-center gap-2
                  rounded-lg px-3 py-2 font-medium
                  ${
                    isCustomersActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
              >

                <Users size={17} />

                Customers

              </Link>

            )}

          </nav>

          {/* Error notification */}

          {error && (

            <p
              role="alert"
              className="m-6 rounded-lg bg-red-50
                p-4 text-sm text-red-700"
            >
              {error}
            </p>

          )}

          {/* Page content */}

          <main className="p-5 md:p-8">
            {children}
          </main>

        </div>

      </div>

    </WorkspaceContext.Provider>
  );
}