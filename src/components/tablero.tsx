"use client";

import { useState, useEffect, type ChangeEvent } from "react";

type CorreoItem = {
  id: string;
  nivel: "alta" | "media" | "baja" | "ignorar" | "revisar";
  categoria: string;
  asunto: string;
  de: string;
  resumen: string;
  accion: string;
  fecha_limite: string;
};

const EJEMPLO_TARJETAS: CorreoItem[] = [
  {
    id: "1",
    nivel: "alta",
    categoria: "Urgente en zonas comunes",
    asunto: "Fuga en el parqueadero",
    de: "torre3.apto502@ejemplo.com",
    resumen: "Cae agua junto a la motobomba del sótano desde anoche.",
    accion: "Enviar un técnico hoy",
    fecha_limite: "Hoy",
  },
  {
    id: "2",
    nivel: "alta",
    categoria: "Legal",
    asunto: "Notificación de tutela",
    de: "juzgado@ejemplo.gov.co",
    resumen: "Se admitió una tutela presentada por un copropietario. Debe responder en dos días hábiles.",
    accion: "Preparar la respuesta con el abogado",
    fecha_limite: "Dos días hábiles",
  },
  {
    id: "3",
    nivel: "media",
    categoria: "Pagos y cartera",
    asunto: "Comprobante de pago",
    de: "apto101@ejemplo.com",
    resumen: "Apartamento 101 envía pago de diciembre y pide paz y salvo.",
    accion: "Verificar el pago y emitir paz y salvo",
    fecha_limite: "",
  },
];

const EJEMPLO_OTROS = ["Cotización anual"];

type PreferenciasPush = {
  activado: boolean;
  silencio_inicio: string | null;
  silencio_fin: string | null;
};

export default function TableroCliente() {
  const [estado, setEstado] = useState("Tablero conectado.");
  const [correos, setCorreos] = useState<CorreoItem[]>([]);
  const [cargando, setCargando] = useState(false);
  const [pushActivo, setPushActivo] = useState(false);
  const [avisosActivados, setAvisosActivados] = useState(true);
  const [silencioInicio, setSilencioInicio] = useState("");
  const [silencioFin, setSilencioFin] = useState("");
  const [guardandoPreferencias, setGuardandoPreferencias] = useState(false);
  const [suscribiendo, setSuscribiendo] = useState(false);

  const esIPhone = /iPad|iPhone|iPod/.test(navigator.userAgent || "");

  async function cargarCorreos() {
    try {
      const res = await fetch("/api/correos");
      if (res.ok) {
        const data = await res.json();
        if (data.correos && data.correos.length > 0) {
          setCorreos(data.correos);
        }
      }
    } catch {}
  }

  useEffect(() => {
    cargarCorreos();
    cargarPreferencias();
  }, []);

  async function cargarPreferencias() {
    try {
      const res = await fetch("/api/push/preferencias");
      if (res.ok) {
        const data: PreferenciasPush = await res.json();
        setAvisosActivados(data.activado !== false);
        setSilencioInicio(data.silencio_inicio || "");
        setSilencioFin(data.silencio_fin || "");
      }
    } catch {}
  }

  async function alActualizar() {
    setCargando(true);
    setEstado("Sincronizando con Gmail...");
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setEstado(`Sincronización exitosa. Mensajes revisados: ${data.count ?? 0}`);
        await cargarCorreos();
      } else {
        setEstado(`Error al sincronizar: ${data.error || "Desconocido"}`);
      }
    } catch (err: any) {
      setEstado(`Error de red al sincronizar: ${err.message}`);
    } finally {
      setCargando(false);
    }
  }

  async function alElegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      const texto = await archivo.text();
      if (!/^\s*\[.+\|\s*(alta|media|baja|ignorar)\s*\]/im.test(texto)) {
        setEstado("Ese archivo no tiene bloques [Nombre | prioridad].");
        return;
      }
      const formData = new FormData();
      formData.append("file", archivo);
      const res = await fetch("/api/claves", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        setEstado("Archivo de claves guardado correctamente.");
      } else {
        setEstado("Error al guardar el archivo en el servidor.");
      }
    } catch {
      setEstado("No se pudo leer o enviar el archivo.");
    } finally {
      e.target.value = "";
    }
  }

  async function alSuscribirPush() {
    if (!("PushManager" in window)) {
      setEstado("Este navegador no soporta avisos push.");
      return;
    }
    setSuscribiendo(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        setEstado("Clave VAPID no configurada en el servidor.");
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: {
            p256dh: btoa(
              String.fromCharCode.apply(null, Array.from(new Uint8Array(subscription.getKey("p256dh")!)))
            ),
            auth: btoa(
              String.fromCharCode.apply(null, Array.from(new Uint8Array(subscription.getKey("auth")!)))
            ),
          },
        }),
      });

      if (res.ok) {
        setPushActivo(true);
        setEstado("Avisos activados. Recibirás alertas de correos urgentes.");
      } else {
        const data = await res.json().catch(() => ({}));
        setEstado("Error al activar avisos: " + (data.error || "desconocido"));
      }
    } catch (err: any) {
      setEstado("No se pudieron activar los avisos: " + err.message);
    } finally {
      setSuscribiendo(false);
    }
  }

  async function alDesuscribirPush() {
    setSuscribiendo(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setPushActivo(false);
      setEstado("Avisos desactivados.");
    } catch (err: any) {
      setEstado("Error al desactivar avisos: " + err.message);
    } finally {
      setSuscribiendo(false);
    }
  }

  async function alGuardarPreferencias() {
    setGuardandoPreferencias(true);
    try {
      const res = await fetch("/api/push/preferencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activado: avisosActivados,
          silencio_inicio: silencioInicio || null,
          silencio_fin: silencioFin || null,
        }),
      });
      if (res.ok) {
        setEstado(avisosActivados ? "Avisos activados." : "Avisos desactivados.");
      } else {
        setEstado("Error al guardar preferencias de avisos.");
      }
    } catch {
      setEstado("Error de red al guardar preferencias.");
    } finally {
      setGuardandoPreferencias(false);
    }
  }

  const listaMostrar = correos.length > 0 ? correos : EJEMPLO_TARJETAS;
  const tarjetasFiltradas = listaMostrar.filter((t) => t.nivel === "alta" || t.nivel === "media");
  const otrosFiltrados = listaMostrar.filter((t) => t.nivel !== "alta" && t.nivel !== "media").map(t => t.asunto);
  const otrosFinal = otrosFiltrados.length > 0 ? otrosFiltrados : EJEMPLO_OTROS;

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 pt-7 pb-10 px-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(24px,5vw,34px)] font-bold tracking-[-0.02em]">
          Lo importante
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={alActualizar}
            disabled={cargando}
            className="btn bg-[color:var(--acc)] text-[color:var(--on)] disabled:opacity-50"
          >
            {cargando ? "Actualizando..." : "Actualizar"}
          </button>
          <label className="btn cursor-pointer">
            Subir archivo de claves
            <input
              id="archivo"
              type="file"
              accept=".txt,text/plain"
              aria-label="Subir archivo de claves"
              onChange={alElegirArchivo}
            />
          </label>
        </div>
      </header>

      <p id="estado" role="status" className="my-4 min-h-[1.5em] text-[color:var(--mut)]">
        {estado}
      </p>

      <section className="glass p-4 mb-5" aria-labelledby="avisos-titulo">
        <h2 id="avisos-titulo" className="text-lg font-bold mb-3">
          Avisos de correos urgentes
        </h2>

        <div className="flex flex-wrap items-center gap-3 mb-3">
          <button
            onClick={pushActivo ? alDesuscribirPush : alSuscribirPush}
            disabled={suscribiendo || cargando}
            className={`btn ${pushActivo ? "bg-red-600 text-white" : "bg-green-600 text-white"} disabled:opacity-60`}
          >
            {suscribiendo ? "Procesando..." : pushActivo ? "Desactivar avisos" : "Activar avisos push"}
          </button>
          <span className="text-xs text-[color:var(--mut)]">
            Solo correos de nivel urgente
          </span>
        </div>

        <label className="flex items-center gap-2 cursor-pointer mb-3">
          <input
            type="checkbox"
            checked={avisosActivados}
            onChange={(e) => setAvisosActivados(e.target.checked)}
            disabled={!pushActivo}
          />
          <span>Recibir avisos ({pushActivo ? "activados" : "suscríbete primero"})</span>
        </label>

        <div className="grid grid-cols-2 gap-3 text-sm mb-3">
          <div>
            <label className="block text-[color:var(--mut)] mb-1">Silencio desde</label>
            <input
              type="time"
              value={silencioInicio}
              onChange={(e) => setSilencioInicio(e.target.value)}
              disabled={!avisosActivados || !pushActivo}
            />
          </div>
          <div>
            <label className="block text-[color:var(--mut)] mb-1">hasta</label>
            <input
              type="time"
              value={silencioFin}
              onChange={(e) => setSilencioFin(e.target.value)}
              disabled={!avisosActivados || !pushActivo}
            />
          </div>
        </div>

        <button
          onClick={alGuardarPreferencias}
          disabled={guardandoPreferencias || !pushActivo}
          className="btn bg-[color:var(--acc)] text-[color:var(--on)] disabled:opacity-50"
        >
          {guardandoPreferencias ? "Guardando..." : "Guardar preferencias"}
        </button>

        {esIPhone && (
          <details className="mt-4 text-sm glass p-3">
            <summary className="cursor-pointer font-bold">iPhone: añadir a la pantalla de inicio</summary>
            <p className="my-2">Abre esta página en Safari, toca el botón de compartir (□↑) y elige “Añadir a pantalla de inicio”. Los avisos funcionarán con la app instalada.</p>
          </details>
        )}
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3.5">
        {tarjetasFiltradas.map((t) => (
          <article key={t.id || t.asunto} className={`glass ${t.nivel === "alta" ? "alta" : "media"}`}>
            <small>
              {t.nivel === "alta" ? "Urgente" : "Por atender"} · {t.categoria || "General"}
            </small>
            <h2 className="my-1.5 text-[17px] font-bold">{t.asunto}</h2>
            <p className="my-1.5">{t.resumen || "Sin resumen"}</p>
            {t.accion && <p className="my-1.5">→ {t.accion}</p>}
            {t.fecha_limite && (
              <p className="fecha my-1.5">Fecha límite: {t.fecha_limite}</p>
            )}
            <p className="text-xs text-[color:var(--mut)] mt-2">De: {t.de}</p>
          </article>
        ))}
      </div>

      {otrosFinal.length > 0 && (
        <details className="glass mt-3.5">
          <summary className="cursor-pointer font-bold">
            {otrosFinal.length} sin resumir / otros
          </summary>
          <ul className="my-2 list-disc pl-6">
            {otrosFinal.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}
