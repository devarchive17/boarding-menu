import { NextResponse, type NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { sincronizarGmail } from "@/lib/gmail";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const permitidoEmail = process.env.ALLOWED_EMAIL?.toLowerCase();
    if (!permitidoEmail) {
      return NextResponse.json({ error: "ALLOWED_EMAIL no configurado" }, { status: 400 });
    }

    // Buscar el usuario administrador en la base de datos
    const userRes = await pool.query('SELECT id FROM "user" WHERE LOWER(email) = $1 LIMIT 1', [permitidoEmail]);
    if (userRes.rows.length === 0) {
      return NextResponse.json({ success: true, message: "Usuario admin no ha iniciado sesión aún" });
    }

    const userId = userRes.rows[0].id;
    const result = await sincronizarGmail(userId);

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("Error en cron sync:", err);
    return NextResponse.json({ error: err.message || "Error interno" }, { status: 500 });
  }
}
