const norm = s => Array.from(String(s).normalize("NFC"), c => c.normalize("NFD")[0].toLowerCase()[0]).join("");
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RANK = { alta: 4, media: 3, baja: 2, ignorar: 1 };

export function leerClaves(src) {
  const reglas = []; let cat = null;
  for (const raw of String(src).split("\n")) {
    const l = raw.replace(/```.*/, "").trim();
    if (!l || l.startsWith("#")) continue;
    const h = l.match(/^\[(.+?)\|\s*(alta|media|baja|ignorar)\s*\]$/i);
    if (h) { cat = { nombre: h[1].trim(), pri: h[2].toLowerCase() }; continue; }
    if (l.startsWith("[")) { cat = null; continue; }
    if (!cat) continue;
    const w = norm(l.replace(/^[-*]\s*/, ""));
    if (!w) continue;
    reglas.push({ ...cat, w, remitente: /@|\.(com|co|net|org)$/.test(w), re: new RegExp("(?<![a-z0-9])" + esc(w) + "(?:s|es)?(?![a-z0-9])") });
  }
  return reglas;
}

export function clasificar(c, reglas) {
  const texto = norm(c.asunto + "\n" + c.texto), de = norm(c.de);
  const hits = reglas.filter(r => r.remitente ? de.includes(r.w) : r.re.test(texto));
  const top = hits.reduce((a, b) => !a || RANK[b.pri] > RANK[a.pri] ? b : a, null);
  return { nivel: top ? top.pri : "revisar", categoria: top ? top.nombre : "" };
}

// Oculta correos y números largos (cédulas, cuentas, celulares) antes de enviar a la IA
export const ocultar = s => String(s).replace(/\S+@\S+/g, "[correo]").replace(/\d(?:[ .-]?\d){5,}/g, "[número]");
