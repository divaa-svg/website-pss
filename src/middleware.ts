import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_PATH = '/m9x7q2z4-r8v3n6w1-p5k2t9';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute =
    pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);

  const response = NextResponse.next();

  if (isAdminRoute) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }

  return response;
}

export const config = {
  matcher: ['/m9x7q2z4-r8v3n6w1-p5k2t9', '/m9x7q2z4-r8v3n6w1-p5k2t9/:path*'],
};
