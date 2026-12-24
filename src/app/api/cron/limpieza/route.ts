import { NextResponse, type NextRequest } from "next/server";
import { limpiarDatosAntiguos } from "@/lib/limpieza";

// Ruta protegida para Vercel Cron. Se ejecuta una vez al día (gratis, plan Hobby).
// Protegida con CRON_SECRET para que nadie más la dispare.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const resultado = await limpiarDatosAntiguos();
    return NextResponse.json({
      success: true,
      message: "Limpieza de datos antiguos completada",
      ...resultado,
    });
  } catch (err) {
    console.error("Error en cron limpieza:", err);
    const mensaje = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }
}
