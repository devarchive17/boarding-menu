import type { Session, User } from "better-auth";
import { correoPermitido } from "./acceso";

type SesionConUsuario = Session & { user: User };

export function sesionPermitida(session: SesionConUsuario | null | undefined): boolean {
  return !!session && correoPermitido(session.user?.email);
}
