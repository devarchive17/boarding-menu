import type { User } from "better-auth";

const permitido = process.env.ALLOWED_EMAIL?.toLowerCase();

export function correoPermitido(correo: string | undefined | null): boolean {
  if (!permitido || !correo) return false;
  return String(correo).toLowerCase() === permitido;
}

export function validarUsuario(user: User | null | undefined): boolean {
  return correoPermitido(user?.email);
}
