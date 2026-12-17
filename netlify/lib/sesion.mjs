// Cat Market · perfiles del panel y sesiones largas.
// Cada administrador tiene usuario y contraseña propios (PBKDF2). Al entrar recibe un token que se
// guarda en su teléfono y dura 180 días (se renueva solo con el uso). En el servidor solo se guarda
// la huella SHA-256 del token, nunca el token. La contraseña maestra de Netlify (ADMIN_PASSWORD)
// queda como acceso de emergencia para recuperar perfiles.
import { getStore } from "@netlify/blobs";

const STORE = "catmarket-cuentas", KEY = "cuentas";
const DIAS = 180 * 864e5, RENUEVA = 10 * 864e5;
const subtle = crypto.subtle, te = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

export const store = () => getStore({ name: STORE, consistency: "strong" });
export const leer = async s => (await s.get(KEY, { type: "json" })) || { users: [], ses: {} };
export const guardar = (s, d) => s.setJSON(KEY, d);

export function maestra() {
  return String(globalThis.Netlify?.env?.get("ADMIN_PASSWORD") ?? globalThis.process?.env?.ADMIN_PASSWORD ?? "").trim();
}
export async function igual(a, b) { // comparación sin fugas de tiempo
  const [x, y] = await Promise.all([subtle.digest("SHA-256", te.encode(String(a))), subtle.digest("SHA-256", te.encode(String(b)))]);
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}
export async function huellaClave(clave, salt) {
  const k = await subtle.importKey("raw", te.encode(clave), "PBKDF2", false, ["deriveBits"]);
  return hex(await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(salt), iterations: 120000 }, k, 256));
}
export const huellaToken = async t => hex(await subtle.digest("SHA-256", te.encode(t)));
export const nuevoToken = () => "s_" + hex(crypto.getRandomValues(new Uint8Array(32)));
export const nuevaSal = () => hex(crypto.getRandomValues(new Uint8Array(16)));

export const MAESTRA = { id: "maestra", nombre: "Acceso maestro", usuario: "" };
export const publico = u => ({ id: u.id, nombre: u.nombre, usuario: u.usuario, creado: u.creado });

// ¿Quién hace la petición? Devuelve { id, nombre, usuario } o null.
// Acepta el token de sesión (x-admin-key: s_...) o la contraseña maestra (compatibilidad).
export async function quien(req) {
  const key = req.headers.get("x-admin-key") || "";
  if (!key || key.length > 300) return null;
  if (!key.startsWith("s_")) {
    const m = maestra();
    return m && (await igual(key, m)) ? MAESTRA : null;
  }
  const s = store(), d = await leer(s), h = await huellaToken(key), ses = d.ses[h];
  const now = Date.now();
  if (!ses || ses.exp < now) return null;
  const u = ses.uid === "maestra" ? MAESTRA : d.users.find(x => x.id === ses.uid);
  if (!u) return null;
  if (ses.exp - now < DIAS - RENUEVA) { ses.exp = now + DIAS; await guardar(s, d); } // se renueva con el uso
  return { ...publico(u), h };
}

export async function abrirSesion(d, uid, disp) {
  const t = nuevoToken(), now = Date.now();
  for (const [k, v] of Object.entries(d.ses)) if (v.exp < now) delete d.ses[k]; // limpia vencidas
  d.ses[await huellaToken(t)] = { uid, exp: now + DIAS, creado: now, disp: String(disp || "").slice(0, 40) };
  return t;
}
