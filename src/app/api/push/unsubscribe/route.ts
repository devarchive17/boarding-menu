import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { correoPermitido } from "@/lib/acceso";
import { pool } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { endpoint } = body;
    if (!endpoint) {
      return NextResponse.json({ error: "Endpoint requerido" }, { status: 400 });
    }

    await pool.query("DELETE FROM suscripciones_push WHERE endpoint = $1 AND usuario = $2", [endpoint, session.user.id]);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Error al desuscribir push:", err);
    return NextResponse.json({ error: err.message || "Error al eliminar suscripción" }, { status: 500 });
  }
}
