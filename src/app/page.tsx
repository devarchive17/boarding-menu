import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import TableroCliente from "@/components/tablero";

async function ContenidoProtegido() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/entrar");
  }
  return <TableroCliente />;
}

export default function Page() {
  return (
    <Suspense fallback={<p>Verificando acceso...</p>}>
      <ContenidoProtegido />
    </Suspense>
  );
}
