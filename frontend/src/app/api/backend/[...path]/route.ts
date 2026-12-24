import {
  NextRequest,
  NextResponse,
} from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL ?? 'http://127.0.0.1:4000';

const APP_ORIGIN =
  process.env.APP_ORIGIN ?? 'http://localhost:3001';

const COOKIE_NAME = 'servicedesk_session';

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

const uuid =
  '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

// ========================================================
// 01. Allowed backend endpoints
// ========================================================

const allowedRoutes: Record<string, RegExp[]> = {
  GET: [
    /^requests$/,
    new RegExp(`^requests/${uuid}$`),
    /^customers$/,
    new RegExp(`^customers/${uuid}$`),
    new RegExp(`^customers/${uuid}/locations$`),
    /^users\/technicians$/,
  ],

  POST: [
    /^requests$/,
    new RegExp(`^requests/${uuid}/progress$`),
    /^customers$/,
    /^customers\/check-duplicates$/,
    new RegExp(`^customers/${uuid}/locations$`),
  ],

  PATCH: [
    new RegExp(`^requests/${uuid}$`),
    new RegExp(`^requests/${uuid}/status$`),
    new RegExp(`^customers/${uuid}$`),
  ],
};

// ========================================================
// 02. Forward authenticated backend requests
// ========================================================

async function forward(
  request: NextRequest,
  context: RouteContext,
) {
  const token =
    request.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { message: 'Authentication required' },
      { status: 401 },
    );
  }

  const { path } = await context.params;

  const endpoint = path.join('/');
  const method = request.method;

  const isAllowed =
    allowedRoutes[method]?.some(
      (pattern) => pattern.test(endpoint),
    );

  if (!isAllowed) {
    return NextResponse.json(
      { message: 'Endpoint not available' },
      { status: 404 },
    );
  }

  // Protect mutation requests against cross-origin access

  if (
    method !== 'GET' &&
    request.headers.get('origin') !== APP_ORIGIN
  ) {
    return NextResponse.json(
      { message: 'Invalid request origin' },
      { status: 403 },
    );
  }

  try {
    const query =
      method === 'GET'
        ? request.nextUrl.search
        : '';

    const upstream = await fetch(
      `${BACKEND_URL}/${endpoint}${query}`,
      {
        method,

        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },

        body:
          method === 'GET'
            ? undefined
            : await request.text(),

        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      },
    );

    const body =
      [204, 205, 304].includes(upstream.status)
        ? null
        : await upstream.text();

    const response = new NextResponse(body, {
      status: upstream.status,

      headers: {
        'Content-Type':
          upstream.headers.get('content-type') ??
          'application/json',

        'Cache-Control': 'no-store',
      },
    });

    // Clear expired or invalid session

    if (upstream.status === 401) {
      response.cookies.set(COOKIE_NAME, '', {
        httpOnly: true,
        secure:
          process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: 'Backend service unavailable' },
      {
        status: 503,

        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}

// ========================================================
// 03. Supported HTTP methods
// ========================================================

export const GET = forward;
export const POST = forward;
export const PATCH = forward;