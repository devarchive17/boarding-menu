import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { correoPermitido } from "@/lib/acceso";
import { pool } from "@/lib/db";

function hhmm(valor: string | undefined): string | null {
  if (!valor) return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(valor);
  return m ? m[0] : null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const res = await pool.query(
      "SELECT activado, silencio_inicio, silencio_fin FROM suscripciones_push WHERE usuario = $1 LIMIT 1",
      [session.user.id]
    );
    if (res.rows.length === 0) {
      return NextResponse.json({ activado: true, silencio_inicio: null, silencio_fin: null });
    }
    return NextResponse.json(res.rows[0]);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { activado, silencio_inicio, silencio_fin } = body;

    const inicio = hhmm(silencio_inicio);
    const fin = hhmm(silencio_fin);

    await pool.query(
      `INSERT INTO suscripciones_push (id, endpoint, claves_p256h, clave_auth, usuario, activado, silencio_inicio, silencio_fin)
       VALUES ($1, '', '', '', $2, $3, $4, $5)
       ON CONFLICT (endpoint) DO NOTHING`,
      ["preferencias-" + session.user.id, session.user.id, activado === false ? false : true, inicio, fin]
    );

    await pool.query(
      `UPDATE suscripciones_push
       SET activado = $1, silencio_inicio = $2, silencio_fin = $3
       WHERE usuario = $4 AND endpoint <> ''`,
      [activado === false ? false : true, inicio, fin, session.user.id]
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error" }, { status: 500 });
  }
}
