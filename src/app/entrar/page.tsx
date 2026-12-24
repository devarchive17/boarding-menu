export default function Entrar() {
  const correo = process.env.ALLOWED_EMAIL ?? "la cuenta configurada";
  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 pt-7 pb-10">
      <h1 className="text-[clamp(24px,5vw,34px)] font-bold tracking-[-0.02em]">
        Acceso al tablero del conjunto
      </h1>
      <p className="my-4">
        Solo la cuenta autorizada (<b>{correo}</b>) puede iniciar sesión.
      </p>
      <a
        href="/api/auth/sign-in/google?callbackUrl=/"
        className="btn inline-block"
      >
        Iniciar sesión con Google
      </a>
      <p className="my-4 text-[color:var(--mut)] text-sm">
        Esto solo lee tu correo (Gmail, solo lectura). Nunca se envía, borra,
        mueve ni marca ningún mensaje.
      </p>
    </main>
  );
}
