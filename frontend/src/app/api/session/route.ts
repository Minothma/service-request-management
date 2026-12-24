import {
  NextRequest,
  NextResponse,
} from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL ?? 'http://127.0.0.1:4000';

const APP_ORIGIN =
  process.env.APP_ORIGIN ?? 'http://localhost:3001';

const COOKIE_NAME = 'servicedesk_session';

function jsonResponse(
  data: unknown,
  status = 200,
) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

function clearSession(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}

function isAllowedOrigin(request: NextRequest) {
  return request.headers.get('origin') === APP_ORIGIN;
}

// ========================================================
// 01. Login
// ========================================================

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return jsonResponse(
      { message: 'Invalid request origin' },
      403,
    );
  }

  try {
    const body = await request.json();

    if (
      typeof body?.email !== 'string' ||
      typeof body?.password !== 'string' ||
      !body.email.trim() ||
      !body.password
    ) {
      return jsonResponse(
        { message: 'Email and password are required' },
        400,
      );
    }

    const upstream = await fetch(
      `${BACKEND_URL}/auth/login`,
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          email: body.email,
          password: body.password,
        }),

        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      },
    );

    if (!upstream.ok) {
      const invalidCredentials =
        upstream.status === 401 ||
        upstream.status === 400;

      return jsonResponse(
        {
          message: invalidCredentials
            ? 'Invalid email or password'
            : 'Unable to sign in. Please try again.',
        },
        invalidCredentials ? upstream.status : 502,
      );
    }

    const data = await upstream.json();

    if (
      typeof data.accessToken !== 'string' ||
      typeof data.expiresIn !== 'number' ||
      data.expiresIn <= 0 ||
      !data.user
    ) {
      return jsonResponse(
        { message: 'Invalid authentication response' },
        502,
      );
    }

    const response = jsonResponse({
      user: data.user,
    });

    response.cookies.set(
      COOKIE_NAME,
      data.accessToken,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: Math.min(data.expiresIn, 900),
      },
    );

    return response;
  } catch {
    return jsonResponse(
      { message: 'Authentication service unavailable' },
      503,
    );
  }
}

// ========================================================
// 02. Retrieve authenticated user
// ========================================================

export async function GET(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    return jsonResponse(
      { message: 'Authentication required' },
      401,
    );
  }

  try {
    const upstream = await fetch(
      `${BACKEND_URL}/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },

        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      },
    );

    if (upstream.status === 401) {
      return clearSession(
        jsonResponse(
          { message: 'Session expired' },
          401,
        ),
      );
    }

    if (!upstream.ok) {
      return jsonResponse(
        { message: 'Unable to retrieve session' },
        502,
      );
    }

    const user = await upstream.json();

    return jsonResponse({ user });
  } catch {
    return jsonResponse(
      { message: 'Authentication service unavailable' },
      503,
    );
  }
}

// ========================================================
// 03. Logout
// ========================================================

export async function DELETE(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return jsonResponse(
      { message: 'Invalid request origin' },
      403,
    );
  }

  return clearSession(
    jsonResponse({
      message: 'Signed out successfully',
    }),
  );
}