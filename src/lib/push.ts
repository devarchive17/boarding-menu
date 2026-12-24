import { setVapidDetails, sendNotification } from "web-push";
import { pool } from "./db.ts";

if (process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
  setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@conjunto.local",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

export function enSilencio(inicio: string | null, fin: string | null): boolean {
  if (!inicio || !fin) return false;
  const ahora = new Date();
  const hhmm = ahora.toLocaleTimeString("es-CO", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
  // Comparación lexicográfica válida para "HH:MM" (incluye cruce de medianoche)
  if (inicio <= fin) {
    return hhmm >= inicio && hhmm <= fin;
  }
  return hhmm >= inicio || hhmm <= fin;
}

export async function enviarPushAUsuario(userId: string, titulo: string, cuerpo: string) {
  if (!process.env.VAPID_PRIVATE_KEY || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
    return;
  }

  try {
    const res = await pool.query(
      "SELECT endpoint, claves_p256h, clave_auth, activado, silencio_inicio, silencio_fin FROM suscripciones_push WHERE usuario = $1 AND activado = TRUE",
      [userId]
    );

    for (const row of res.rows) {
      if (enSilencio(row.silencio_inicio, row.silencio_fin)) continue;

      const pushSubscription = {
        endpoint: row.endpoint,
        keys: {
          p256dh: row.claves_p256h,
          auth: row.clave_auth,
        },
      };

      try {
        await sendNotification(
          pushSubscription,
          JSON.stringify({ title: titulo, body: cuerpo })
        );
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await pool.query("DELETE FROM suscripciones_push WHERE endpoint = $1", [row.endpoint]);
        }
      }
    }
  } catch (err) {
    console.error("Error enviando push:", err);
  }
}
