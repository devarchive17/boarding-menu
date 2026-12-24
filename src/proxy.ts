import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Rutas públicas: no requieren sesión.
const PUBLIC = ["/entrar", "/api/auth", "/_next", "/sw.js", "/icons/", "/manifest"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p))) {
    return NextResponse.next();
  }
  let session;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    // Fallo cerrado: si no se puede verificar la sesión, se niega el acceso.
    session = null;
  }
  if (!session) {
    return NextResponse.redirect(new URL("/entrar", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|sw\\.js|icons/|manifest|api/auth|entrar).*)"],
};
