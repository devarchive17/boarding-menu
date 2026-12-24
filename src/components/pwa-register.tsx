"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    // Solo en producción: en desarrollo el cache-first de estáticos serviría chunks viejos y rompería HMR.
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("No se pudo registrar el service worker", error));
  }, []);

  return null;
}
