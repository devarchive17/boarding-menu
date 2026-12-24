import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { pool } from "@/lib/db";
import { correoPermitido } from "@/lib/acceso";

export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const res = await pool.query('SELECT * FROM correos ORDER BY fecha DESC LIMIT 50');
    return NextResponse.json({ correos: res.rows });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
