import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

// Solo la administradora (sesión válida y correo permitido) puede ver el manual.
async function verificarSesion() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/entrar");
}

export default function Manual() {
  verificarSesion();

  return (
    <main className="mx-auto w-full max-w-[720px] px-6 py-10 text-[color:var(--ink)]">
      <h1 className="text-2xl font-bold mb-6">Manual de la administradora</h1>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">1. ¿Qué hace esta aplicación?</h2>
        <ul className="list-disc pl-6 mb-3 space-y-1 text-sm">
          <li>Lee únicamente los correos de la bandeja de entrada de Gmail (solo lectura). No responde, no envía, no borra ni mueve correos.</li>
          <li>Filtra los correos por el archivo de palabras clave que subís y los clasifica por prioridad (alta, media, baja, ignorar).</li>
          <li>Resume los correos urgentes y de media prioridad para mostrar solo lo importante.</li>
          <li>Avisa por notificación en el teléfono cuando llega un correo urgente, con la app cerrada.</li>
        </ul>
      </section>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">2. Subir el archivo de claves</h2>
        <p className="mb-3 text-sm">Desde el tablero, subí un archivo <code className="font-mono text-xs">.txt</code> con bloques así:</p>
        <pre className="mb-3 text-xs bg-[color:var(--mute-bg)] p-3 rounded overflow-x-auto">
`[Urgente en zonas comunes | alta]
fuga
inundación
motobomba

[Legal | alta]
tutela
demanda

[Pagos y cartera | media]
cuota de administración
paz y salvo

[Publicidad | ignorar]
newsletter
promoción`</pre>
        <p className="text-sm">
          Cada bloque empieza por <code className="font-mono text-xs">[Nombre | prioridad]</code>. Las líneas que siguen son palabras clave.
          <code className="font-mono text-xs">#</code> inicia un comentario. Gana la prioridad más alta. Sin coincidencia se clasifica como &quot;revisar&quot;.
        </p>
      </section>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">3. Niveles y tarjetas</h2>
        <table className="w-full text-sm border-collapse mb-3">
          <thead>
            <tr className="text-[color:var(--mute)]">
              <th className="text-left pb-1">Nivel</th>
              <th className="text-left pb-1">Significado</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="font-bold">Urgente</td><td>Alta. Aparece en tarjetas destacadas y activa el aviso push.</td></tr>
            <tr><td className="font-bold">Por atender</td><td>Media. Aparece en tarjetas normales.</td></tr>
            <tr><td className="font-bold">Baja</td><td>No aparece en tarjetas; solo en &quot;sin resumir / otros&quot;.</td></tr>
            <tr><td className="font-bold">Ignorar</td><td>No se muestra.</td></tr>
            <tr><td className="font-bold">Revisar</td><td>No coincidió con ninguna clave; se muestra plegado.</td></tr>
          </tbody>
        </table>
        <p className="text-sm">
          Cada tarjeta muestra resumen, acción y fecha límite tal como dice el correo. Los resumenes se pueden ver desplegando &quot;sin resumir / otros&quot;.
        </p>
      </section>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">4. Avisos en el teléfono</h2>
        <ul className="list-disc pl-6 mb-3 space-y-1 text-sm">
          <li>Activá &quot;Activar avisos push&quot; en el tablero y suscribite.</li>
          <li>Los avisos solo son para correos de nivel urgente.</li>
          <li>Podés poner un horario de silencio (por ejemplo, 22:00 a 08:00) para no recibir avisos de noche.</li>
          <li>En iPhone: abrí la app en Safari, tocá el botón de compartir (□↑) y elegí &quot;Añadir a pantalla de inicio&quot;. Los avisos funcionan con la app instalada (iOS 16.4+).</li>
        </ul>
      </section>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">5. Privacidad y seguridad</h2>
        <ul className="list-disc pl-6 mb-3 space-y-1 text-sm">
          <li>Solo puede entrar el correo autorizado (<code className="font-mono text-xs">ALLOWED_EMAIL</code>). Cualquier otra cuenta de Google es rechazada.</li>
          <li>La aplicación es de solo lectura sobre Gmail: nunca se envía, borra, mueve ni marca un correo.</li>
          <li>Antes de enviar un correo a Groq para resumirlo, se ocultan direcciones de correo y números largos (cédulas, cuentas, celulares).</li>
          <li>No se guarda el cuerpo del correo; solo asunto, remitente, fecha, nivel, categoría, resumen, acción y fecha límite.</li>
          <li>Las notificaciones push nunca muestran nombres ni datos de residentes en la pantalla bloqueada.</li>
          <li>Los datos antiguos se borran solos: correos de más de 90 días y errores de más de 30 días se eliminan de la base local cada día a las 3:00 a. m.</li>
          <li>La tarea automática de sincronización cada 15 minutos está protegida con una clave secreta (<code className="font-mono text-xs">CRON_SECRET</code>).</li>
        </ul>
      </section>

      <section className="mb-8 glass p-5 rounded-xl">
        <h2 className="text-lg font-bold mb-3">6. Cerrar sesión</h2>
        <p className="text-sm">Usá el botón de salir del tablero o cerrá la pestaña. La sesión dura 30 días.</p>
      </section>

      <p className="text-xs text-[color:var(--mute)] mt-8">
        App para una administradora de conjuntos residenciales en Colombia. Solo lectura, sin datos de residentes en pantalla bloqueada.
      </p>
    </main>
  );
}
