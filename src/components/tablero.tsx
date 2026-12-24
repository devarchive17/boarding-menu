"use client";

import { useState, type ChangeEvent } from "react";

type Tarjeta = {
  nivel: "alta" | "media";
  categoria: string;
  asunto: string;
  resumen: string;
  accion: string;
  fecha_limite: string;
};

const EJEMPLO: { tarjetas: Tarjeta[]; otros: string[] } = {
  tarjetas: [
    {
      nivel: "alta",
      categoria: "Urgente en zonas comunes",
      asunto: "Fuga en el parqueadero",
      resumen: "Cae agua junto a la motobomba del sótano desde anoche.",
      accion: "Enviar un técnico hoy",
      fecha_limite: "Hoy",
    },
    {
      nivel: "alta",
      categoria: "Legal",
      asunto: "Notificación de tutela",
      resumen: "Se admitió una tutela presentada por un copropietario. Debe responder en dos días hábiles.",
      accion: "Preparar la respuesta con el abogado",
      fecha_limite: "Dos días hábiles",
    },
    {
      nivel: "media",
      categoria: "Pagos y cartera",
      asunto: "Comprobante de pago",
      resumen: "Apartamento 101 envía pago de diciembre y pide paz y salvo.",
      accion: "Verificar el pago y emitir paz y salvo",
      fecha_limite: "",
    },
  ],
  otros: ["Cotización anual"],
};

const MENSAJE_EJEMPLO =
  "Vista de ejemplo: estos resúmenes están escritos a mano y el archivo no cambia el resultado. Con Groq funciona al subirla a Vercel.";

export default function TableroCliente() {
  const [estado, setEstado] = useState(MENSAJE_EJEMPLO);

  async function alElegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      const texto = await archivo.text();
      if (/^\s*\[.+\|\s*(alta|media|baja|ignorar)\s*\]/im.test(texto)) {
        setEstado(`${MENSAJE_EJEMPLO} Archivo recibido.`);
      } else {
        setEstado("Ese archivo no tiene bloques [Nombre | prioridad].");
      }
    } catch {
      setEstado("No se pudo leer el archivo.");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 pt-7 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(24px,5vw,34px)] font-bold tracking-[-0.02em]">
          Lo importante
        </h1>
        <label className="btn">
          Subir archivo de claves
          <input
            id="archivo"
            type="file"
            accept=".txt,text/plain"
            aria-label="Subir archivo de claves"
            onChange={alElegirArchivo}
          />
        </label>
      </header>

      <p
        id="estado"
        role="status"
        className="my-4 min-h-[1.5em] text-[color:var(--mut)]"
      >
        {estado}
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3.5">
        {EJEMPLO.tarjetas.map((t) => (
          <article key={t.asunto} className={`glass ${t.nivel}`}>
            <small>
              {t.nivel === "alta" ? "Urgente" : "Por atender"} · {t.categoria}
            </small>
            <h2 className="my-1.5 text-[17px] font-bold">{t.asunto}</h2>
            <p className="my-1.5">{t.resumen}</p>
            {t.accion && <p className="my-1.5">→ {t.accion}</p>}
            {t.fecha_limite && (
              <p className="fecha my-1.5">Fecha límite: {t.fecha_limite}</p>
            )}
          </article>
        ))}
      </div>

      {EJEMPLO.otros.length > 0 && (
        <details className="glass mt-3.5">
          <summary className="cursor-pointer font-bold">
            {EJEMPLO.otros.length} sin resumir
          </summary>
          <ul className="my-2 list-disc pl-6">
            {EJEMPLO.otros.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
