import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { correoPermitido } from "@/lib/acceso";
import { pool } from "@/lib/db";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { endpoint, keys } = body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json({ error: "Suscripción inválida" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO suscripciones_push (id, endpoint, claves_p256h, clave_auth, usuario)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (endpoint) DO UPDATE SET claves_p256h = $3, clave_auth = $4, usuario = $5`,
      [id, endpoint, keys.p256dh, keys.auth, session.user.id]
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Error al suscribir push:", err);
    return NextResponse.json({ error: err.message || "Error al guardar suscripción" }, { status: 500 });
  }
}
