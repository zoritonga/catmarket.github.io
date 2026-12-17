// Cat Market · cuentas del panel: entrar, salir, perfil, contraseña y administradores.
// POST /api/cuentas  { op, ... }   (todo menos "entrar" pide el token en x-admin-key)
import { store, leer, guardar, maestra, igual, huellaClave, nuevaSal, abrirSesion, quien, publico, MAESTRA } from "../lib/sesion.mjs";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const usuarioOk = u => /^[a-z0-9._-]{3,24}$/.test(u);
const normUsuario = u => txt(u, 40).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "");
const fallos = new Map(); // ip -> [ms]

async function crearUser(d, nombre, usuario, clave) {
  nombre = txt(nombre, 40); usuario = normUsuario(usuario);
  if (!nombre) return "Escribe un nombre";
  if (!usuarioOk(usuario)) return "El usuario debe tener de 3 a 24 letras o números (sin espacios)";
  if (d.users.some(u => u.usuario === usuario)) return "Ese usuario ya existe";
  if (String(clave || "").length < 6) return "La contraseña debe tener al menos 6 caracteres";
  if (d.users.length >= 10) return "Máximo 10 administradores";
  const salt = nuevaSal();
  d.users.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nombre, usuario, salt, hash: await huellaClave(String(clave), salt), creado: Date.now() });
  return "";
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  try {
    const body = (await req.json().catch(() => null)) || {};
    const s = store();

    if (body.op === "entrar") {
      const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "?";
      const now = Date.now(), recientes = (fallos.get(ip) || []).filter(t => now - t < 15 * 60e3);
      if (recientes.length >= 8) return json({ error: "Demasiados intentos. Espera 15 minutos." }, 429);
      const d = await leer(s), usuario = normUsuario(body.usuario), clave = String(body.clave || "");
      let uid = "";
      if (usuario) {
        const u = d.users.find(x => x.usuario === usuario);
        if (u && (await igual(await huellaClave(clave, u.salt), u.hash))) uid = u.id;
      } else if (maestra() && (await igual(clave, maestra()))) uid = "maestra";
      if (!uid) {
        fallos.set(ip, [...recientes, now]); if (fallos.size > 5000) fallos.clear();
        return json({ error: !usuario && d.users.length ? "Escribe tu usuario" : "Usuario o contraseña incorrectos" }, 401);
      }
      const token = await abrirSesion(d, uid, body.disp);
      await guardar(s, d);
      const yo = uid === "maestra" ? MAESTRA : publico(d.users.find(x => x.id === uid));
      return json({ ok: true, token, yo, users: d.users.map(publico), crearPerfil: uid === "maestra" && !d.users.length });
    }

    const yo = await quien(req);
    if (!yo) return json({ error: "Sesión vencida. Entra de nuevo." }, 401);
    const d = await leer(s);
    const lista = () => json({ ok: true, yo: yo.id === "maestra" ? MAESTRA : publico(d.users.find(u => u.id === yo.id) || yo), users: d.users.map(publico), crearPerfil: yo.id === "maestra" && !d.users.length });

    if (body.op === "yo") return lista();

    if (body.op === "salir") { if (yo.h) { delete d.ses[yo.h]; await guardar(s, d); } return json({ ok: true }); }

    if (body.op === "salirTodo") { // cierra este perfil en todos los dispositivos
      for (const [k, v] of Object.entries(d.ses)) if (v.uid === yo.id) delete d.ses[k];
      await guardar(s, d); return json({ ok: true });
    }

    if (body.op === "crear") {
      const e = await crearUser(d, body.nombre, body.usuario, body.clave);
      if (e) return json({ error: e }, 400);
      // el acceso maestro que crea el primer perfil se convierte en ese perfil
      if (yo.id === "maestra" && yo.h && d.users.length === 1) d.ses[yo.h].uid = d.users[0].id;
      await guardar(s, d);
      if (yo.id === "maestra" && d.users.length === 1) { yo.id = d.users[0].id; }
      return lista();
    }

    if (body.op === "perfil") {
      const u = d.users.find(x => x.id === (yo.id === "maestra" ? "" : yo.id));
      if (!u) return json({ error: "El acceso maestro no tiene perfil: entra con tu usuario" }, 400);
      const nombre = txt(body.nombre, 40), usuario = normUsuario(body.usuario);
      if (!nombre) return json({ error: "Escribe tu nombre" }, 400);
      if (!usuarioOk(usuario)) return json({ error: "El usuario debe tener de 3 a 24 letras o números (sin espacios)" }, 400);
      if (d.users.some(x => x.usuario === usuario && x.id !== u.id)) return json({ error: "Ese usuario ya existe" }, 400);
      u.nombre = nombre; u.usuario = usuario;
      await guardar(s, d); return lista();
    }

    if (body.op === "clave") { // cambiar mi contraseña
      const u = d.users.find(x => x.id === yo.id);
      if (!u) return json({ error: "El acceso maestro no tiene contraseña propia: se cambia en Netlify" }, 400);
      if (!(await igual(await huellaClave(String(body.actual || ""), u.salt), u.hash))) return json({ error: "Tu contraseña actual no coincide" }, 400);
      if (String(body.nueva || "").length < 6) return json({ error: "La contraseña nueva debe tener al menos 6 caracteres" }, 400);
      u.salt = nuevaSal(); u.hash = await huellaClave(String(body.nueva), u.salt);
      for (const [k, v] of Object.entries(d.ses)) if (v.uid === u.id && k !== yo.h) delete d.ses[k]; // cierra los demás dispositivos
      await guardar(s, d); return lista();
    }

    if (body.op === "claveDe") { // poner contraseña nueva a otro administrador (si la olvidó)
      const u = d.users.find(x => x.id === txt(body.id, 40));
      if (!u) return json({ error: "Ese administrador ya no existe" }, 404);
      if (u.id === yo.id) return json({ error: "Para tu contraseña usa “Cambiar contraseña”" }, 400);
      if (String(body.nueva || "").length < 6) return json({ error: "La contraseña debe tener al menos 6 caracteres" }, 400);
      u.salt = nuevaSal(); u.hash = await huellaClave(String(body.nueva), u.salt);
      for (const [k, v] of Object.entries(d.ses)) if (v.uid === u.id) delete d.ses[k];
      await guardar(s, d); return lista();
    }

    if (body.op === "borrar") {
      const id = txt(body.id, 40);
      if (id === yo.id) return json({ error: "No puedes quitarte a ti mismo" }, 400);
      if (!d.users.some(u => u.id === id)) return json({ error: "Ese administrador ya no existe" }, 404);
      d.users = d.users.filter(u => u.id !== id);
      for (const [k, v] of Object.entries(d.ses)) if (v.uid === id) delete d.ses[k];
      await guardar(s, d); return lista();
    }

    return json({ error: "Operación desconocida" }, 400);
  } catch (e) {
    return json({ error: "Error del servidor" }, 500);
  }
};

export const config = { path: "/api/cuentas" };
