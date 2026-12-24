'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import {
  Headset,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/session', {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.message ?? 'Unable to sign in.',
        );

        return;
      }

      router.replace('/dashboard');
    } catch {
      setError(
        'Unable to connect to the service. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[44%_56%]">

      {/* Brand panel */}

      <section className="relative hidden flex-col
        justify-between overflow-hidden
        bg-slate-950 p-12 text-white lg:flex">

        <div className="absolute -right-48 -top-48
          h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-3">
            <Headset size={27} />
          </div>

          <span className="text-2xl font-semibold">
            ServiceDesk
          </span>
        </div>

        <div className="relative max-w-lg">
          <h1 className="text-4xl font-semibold
            leading-tight xl:text-5xl">
            Customer and service request management.
          </h1>

          <div className="mt-8 space-y-4 text-slate-300">
            {[
              'Manage customers and service locations',
              'Track requests from intake to closure',
              'Monitor service deadlines and assignments',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3"
              >
                <ShieldCheck
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-slate-400">
          ServiceDesk · Staff Workspace
        </p>

      </section>

      {/* Login form */}

      <section className="flex items-center
        justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-blue-600
              p-3 text-white">
              <Headset size={24} />
            </div>

            <span className="text-xl font-bold">
              ServiceDesk
            </span>
          </div>

          <h2 className="text-3xl font-bold
            tracking-tight text-slate-900">
            Welcome back
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Sign in to access your workspace.
          </p>

          <form
            onSubmit={handleLogin}
            className="mt-8 space-y-5"
          >

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm
                  font-semibold text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
                className="w-full rounded-xl border
                  border-slate-300 bg-white px-4 py-3
                  text-sm outline-none transition
                  focus:border-blue-600
                  focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm
                  font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={
                    showPassword ? 'text' : 'password'
                  }
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  required
                  className="w-full rounded-xl border
                    border-slate-300 bg-white px-4 py-3
                    pr-12 text-sm outline-none transition
                    focus:border-blue-600
                    focus:ring-4 focus:ring-blue-100"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute inset-y-0 right-4
                    flex items-center text-slate-400
                    hover:text-slate-700"
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200
                  bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center
                justify-center gap-2 rounded-xl
                bg-blue-600 px-4 py-3.5 text-sm
                font-semibold text-white transition
                hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} />
                </>
              )}
            </button>

          </form>

          <div className="mt-8 flex items-center justify-center
            gap-2 text-xs text-slate-500">

            <ShieldCheck size={15} />

            Staff accounts only

          </div>

        </div>

      </section>

    </main>
  );
}