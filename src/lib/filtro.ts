export interface ReglaClave {
  nombre: string;
  pri: "alta" | "media" | "baja" | "ignorar";
  w: string;
  remitente: boolean;
  re: RegExp;
}
export interface Correo {
  de: string;
  asunto: string;
  texto: string;
  id?: number;
}
export interface Clasificacion {
  nivel: "alta" | "media" | "baja" | "ignorar" | "revisar";
  categoria: string;
}

const norm = (s: string) =>
  Array.from(String(s).normalize("NFC"), (c) =>
    c.normalize("NFD")[0]?.toLowerCase() ?? ""
  ).join("");
const esc = (s: string) =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RANK: Record<string, number> = { alta: 4, media: 3, baja: 2, ignorar: 1 };

export function leerClaves(src: string): ReglaClave[] {
  const reglas: ReglaClave[] = [];
  let cat: { nombre: string; pri: ReglaClave["pri"] } | null = null;
  for (const raw of String(src).split("\n")) {
    const l = raw.replace(/```.*/, "").trim();
    if (!l || l.startsWith("#")) continue;
    const h = l.match(/^\[(.+?)\|\s*(alta|media|baja|ignorar)\s*\]$/i);
    if (h) {
      cat = { nombre: h[1].trim(), pri: h[2].toLowerCase() as ReglaClave["pri"] };
      continue;
    }
    if (l.startsWith("[")) {
      cat = null;
      continue;
    }
    if (!cat) continue;
    const w = norm(l.replace(/^[-*]\s*/, ""));
    if (!w) continue;
    reglas.push({
      ...cat,
      w,
      remitente: /@|\.(com|co|net|org)$/.test(w),
      re: new RegExp("(?<![a-z0-9])" + esc(w) + "(?:s|es)?(?![a-z0-9])"),
    });
  }
  return reglas;
}

export function clasificar(
  c: Correo,
  reglas: ReglaClave[]
): Clasificacion {
  const texto = norm(c.asunto + "\n" + c.texto);
  const de = norm(c.de);
  const hits = reglas.filter((r) =>
    r.remitente ? de.includes(r.w) : r.re.test(texto)
  );
  const top = hits.reduce(
    (a, b) => (!a || RANK[b.pri] > RANK[a.pri] ? b : a),
    null as ReglaClave | null
  );
  return {
    nivel: (top?.pri as Clasificacion["nivel"]) ?? "revisar",
    categoria: top?.nombre ?? "",
  };
}

export const ocultar = (s: string) =>
  String(s).replace(/\S+@\S+/g, "[correo]").replace(/\d(?:[ .-]?\d){5,}/g, "[número]");
