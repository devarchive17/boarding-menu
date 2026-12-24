import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { sincronizarGmail } from "@/lib/gmail";
import { correoPermitido } from "@/lib/acceso";

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session || !correoPermitido(session.user?.email)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const result = await sincronizarGmail(session.user.id);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("Error en sincronización:", err);
    return NextResponse.json({ error: err.message || "Error al sincronizar" }, { status: 500 });
  }
}
