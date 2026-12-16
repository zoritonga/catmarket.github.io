// Inventario privado de Cat Market: compras por caja, ventas a precio real y salidas.
// Vive en /.netlify/functions/inventario. Todo pide la contraseña del panel (se valida contra
// /api/products?auth=1), salvo op "pedido": la tienda avisa que alguien envió su carrito por
// WhatsApp. Ese pedido queda pendiente y solo cuenta en el stock cuando el panel lo confirma.
import { getStore } from "@netlify/blobs";

const KEY = "movimientos";
const MAX_MOVS = 20000;
const okKeys = new Map(); // huella de contraseña -> vence (ms)
const PED_KEY = "pedidos";
const MAX_PEND = 300;
const hits = new Map(); // ip -> [ms] para frenar abusos del endpoint público
const PUSH_KEY = "push"; // claves VAPID + teléfonos suscritos a los avisos

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

async function authorized(req) {
  const key = req.headers.get("x-admin-key") || "";
  if (!key || key.length > 300) return false;
  const now = Date.now();
  if ((okKeys.get(key) || 0) > now) return true;
  const r = await fetch(new URL("/api/products?auth=1", req.url), {
    headers: { "x-admin-key": key },
    cache: "no-store",
  });
  if (r.ok) okKeys.set(key, now + 10 * 60 * 1000);
  return r.ok;
}

const num = (v, min, max) => {
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const mapa = (o, min, max) => {
  const out = {};
  if (!o || typeof o !== "object") return out;
  for (const [k, v] of Object.entries(o).slice(0, 80)) {
    const key = txt(k, 40), n = num(v, min, max);
    if (key && n) out[key] = Math.round(n);
  }
  return out;
};
const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : new Date().toISOString().slice(0, 10));

const hoyMerida = () => new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);

/* ---------------- avisos push (Web Push estándar, sin servicios externos) ----------------
   Las claves VAPID se crean solas la primera vez y se guardan en Blobs. Cada aviso se cifra
   (RFC 8291, aes128gcm) para el teléfono que lo recibe y se firma con la clave del sitio (RFC 8292). */
const subtle = crypto.subtle, te = new TextEncoder();
const b64e = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), c => c.charCodeAt(0));
const junta = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info },
  await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));
const PUSH_OK = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|mozilla\.com|mozaws\.net|push\.apple\.com|notify\.windows\.com)\//i;

async function pushCfg(store) {
  let c = await store.get(PUSH_KEY, { type: "json" });
  if (c && c.pub) return c;
  const k = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  c = { pub: b64e(await subtle.exportKey("raw", k.publicKey)), jwk: await subtle.exportKey("jwk", k.privateKey), subs: [] };
  await store.setJSON(PUSH_KEY, c);
  return c;
}

async function cifrar(sub, texto) {
  const ua = b64d(sub.keys.p256dh), auth = b64d(sub.keys.auth);
  const eph = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await subtle.exportKey("raw", eph.publicKey));
  const uaKey = await subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, junta(te.encode("WebPush: info\0"), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, junta(te.encode(texto), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return junta(head, as, ct);
}

async function vapid(cfg, endpoint, sitio) {
  const enc = o => b64e(te.encode(JSON.stringify(o)));
  const sinFirma = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: sitio });
  const key = await subtle.importKey("jwk", cfg.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(sinFirma));
  return `vapid t=${sinFirma}.${b64e(firma)}, k=${cfg.pub}`;
}

// Manda {title, body} a todos los teléfonos suscritos (menos al que hizo el cambio). Nunca rompe la operación.
async function avisar(store, req, msg, salvo = "", solo = "") {
  try {
    const cfg = await store.get(PUSH_KEY, { type: "json" });
    const subs = ((cfg && cfg.subs) || []).filter(s => (solo ? s.endpoint === solo : s.endpoint !== salvo));
    if (!subs.length) return [];
    const sitio = new URL(req.url).origin.replace(/^http:/, "https:");
    const texto = JSON.stringify({ title: txt(msg.title, 90), body: txt(msg.body, 400).replace(/ \| /g, "\n"), tag: msg.tag || "", url: "/admin.html#inv" });
    const res = await Promise.all(subs.map(async s => {
      try {
        const r = await fetch(s.endpoint, { method: "POST", body: await cifrar(s, texto), headers: { TTL: "86400", Urgency: "high",
          "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapid(cfg, s.endpoint, sitio) } });
        return { endpoint: s.endpoint, status: r.status };
      } catch (_) { return { endpoint: s.endpoint, status: 0 }; }
    }));
    const muertas = new Set(res.filter(x => x.status === 404 || x.status === 410).map(x => x.endpoint));
    if (muertas.size) { const c = await store.get(PUSH_KEY, { type: "json" }); c.subs = c.subs.filter(s => !muertas.has(s.endpoint)); await store.setJSON(PUSH_KEY, c); }
    return res;
  } catch (_) { return []; }
}

const pesos = n => "$" + Math.round(Number(n) || 0).toLocaleString("es-MX");
const pz = n => n + (Math.abs(n) === 1 ? " pieza" : " piezas");
const cjs = n => n + (n === 1 ? " caja" : " cajas");
const lineaItems = items => items.map(i => `${i.q}× ${i.producto}${i.sabor ? " (" + i.sabor + ")" : ""}`).join(", ");
function msgMov(m) {
  const prod = m.producto || m.pid, sab = m.sabor ? " · " + m.sabor : "";
  if (m.tipo === "venta") {
    const tot = (m.modo === "caja" ? m.cajas : m.piezas) * m.precio + (m.envio || 0);
    return { title: `💰 Venta ${pesos(tot)}${m.credito ? " (fiado)" : ""}`,
      body: `${m.modo === "caja" ? cjs(m.cajas) + " (" + pz(m.piezas) + ")" : pz(m.piezas)} · ${prod}${sab}${m.envio ? " · envío " + pesos(m.envio) : ""}${m.credito && m.cliente ? " · debe " + m.cliente : ""}` };
  }
  if (m.tipo === "compra") return { title: "📦 Entró stock", body: `${m.cajas ? cjs(m.cajas) + " · " : ""}${pz(m.piezas)} · ${prod}${sab}` };
  if (m.tipo === "salida") return { title: "📤 Salida sin venta", body: `${pz(m.piezas)} · ${prod}${sab} · ${m.motivo}` };
  if (m.tipo === "abrir") return { title: "📭 Caja abierta", body: `${prod} · pasa a piezas sueltas` };
  const neto = (m.dCajas || 0) * (m.porCaja || 10) + (Object.keys(m.dSueltas || {}).length ? Object.values(m.dSueltas).reduce((a, d) => a + d, 0) : m.piezas || 0);
  return { title: "✏️ Stock corregido", body: `${prod} · ${neto ? (neto > 0 ? "+" : "") + pz(neto) : "piezas movidas entre sabores"}` };
}

// Pedido público desde la tienda: precios y productos se validan contra el catálogo.
// En Netlify el aviso termina después de responder (context.waitUntil) para no hacer esperar a nadie.
const luego = (context, p) => (context && typeof context.waitUntil === "function" ? context.waitUntil(p) : p);

async function nuevoPedido(req, body, store, context) {
  const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "?";
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60e3);
  if (recent.length >= 8) return json({ error: "Demasiados pedidos seguidos" }, 429);
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) hits.clear();

  const r = await fetch(new URL("/api/products", req.url), { cache: "no-store" });
  const cat = await r.json().catch(() => null);
  const list = Array.isArray(cat) ? cat : cat && Array.isArray(cat.products) ? cat.products : [];
  const byId = new Map(list.filter(p => p && p.id && !String(p.id).startsWith("__")).map(p => [String(p.id), p]));

  const items = [];
  for (const it of (Array.isArray(body.items) ? body.items : []).slice(0, 40)) {
    const p = byId.get(txt(it && it.pid, 80)), q = num(it && it.q, 1, 200);
    if (!p || !q) continue;
    const sabores = (Array.isArray(p.sabores) ? p.sabores : []).map(x => String((x && x.n) || "").trim()).filter(Boolean);
    const pedido = txt(it.sabor, 40), sabor = sabores.find(x => x.toLowerCase() === pedido.toLowerCase()) || "";
    const lista = Number(p.precio) || 0, cliente = num(it.precio, 0, 1e6);
    const precio = cliente && cliente <= lista && cliente >= lista * 0.3 ? cliente : lista;
    items.push({ pid: String(p.id), producto: txt(p.nombre, 80), sabor, q: Math.round(q), precio, lista });
  }
  if (!items.length) return json({ error: "Pedido vacío" }, 400);

  const data = (await store.get(PED_KEY, { type: "json" })) || { list: [] };
  const firma = JSON.stringify(items.map(i => [i.pid, i.sabor, i.q]));
  const dup = data.list.find(p => p.firma === firma && now - p.creado < 15 * 60e3);
  if (dup) return json({ ok: true, id: dup.id });
  if (data.list.length >= MAX_PEND) return json({ error: "Demasiados pedidos pendientes" }, 429);
  const id = now.toString(36) + Math.random().toString(36).slice(2, 6);
  data.list.push({ id, creado: now, fecha: hoyMerida(), entrega: body.entrega === "delivery" ? "delivery" : "pickup", items, firma,
    total: items.reduce((a, i) => a + i.q * i.precio, 0) });
  await store.setJSON(PED_KEY, data);
  await luego(context, avisar(store, req, { title: `🛒 Pedido nuevo de la web · ${pesos(data.list[data.list.length - 1].total)}`,
    body: `${lineaItems(items)} | ${body.entrega === "delivery" ? "🛵 Delivery" : "🏪 Pasa a recoger"} · confírmalo en el panel`, tag: "ped-" + id }));
  return json({ ok: true, id });
}

// Normaliza un movimiento; devuelve null si no es válido.
function cleanMov(m) {
  if (!m || typeof m !== "object") return null;
  const tipo = ["compra", "venta", "salida", "ajuste", "abrir"].includes(m.tipo) ? m.tipo : null;
  const pid = txt(m.pid, 80);
  if (!tipo || !pid) return null;
  const base = {
    id: txt(m.id, 40) || Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    tipo,
    fecha: day(m.fecha),
    pid,
    producto: txt(m.producto, 80),
    sabor: txt(m.sabor, 40),
    nota: txt(m.nota, 160),
    creado: Date.now(),
  };
  if (tipo === "compra") {
    const cajas = num(m.cajas, 0, 1000), porCaja = num(m.porCaja, 1, 1000), costo = num(m.costo, 0, 1e6);
    const piezas = num(m.piezas, 1, 100000);
    if (piezas === null || costo === null) return null;
    return { ...base, piezas, cajas: cajas ?? 0, porCaja: porCaja ?? 10, costo, comp: mapa(m.comp, 0, 1000), sab: mapa(m.sab, 0, 100000) };
  }
  if (tipo === "abrir") return base;
  if (tipo === "ajuste") {
    const costo = num(m.costo, 0, 1e6), dCajas = Math.round(num(m.dCajas, -1000, 1000) || 0), dSueltas = mapa(m.dSueltas, -100000, 100000);
    const piezas = num(m.piezas, -100000, 100000) || 0;
    if (costo === null || (!dCajas && !piezas && !Object.keys(dSueltas).length)) return null;
    return { ...base, piezas, costo, dCajas, dSueltas, porCaja: num(m.porCaja, 1, 1000) ?? 10 };
  }
  const piezas = num(m.piezas, 1, 100000), costo = num(m.costo, 0, 1e6);
  if (piezas === null || costo === null) return null;
  if (tipo === "venta") {
    const precio = num(m.precio, 0, 1e6), lista = num(m.lista, 0, 1e6);
    if (precio === null) return null;
    const envio = num(m.envio, 0, 1e5), modo = m.modo === "caja" ? "caja" : "pieza";
    const cajas = modo === "caja" ? num(m.cajas, 1, 1000) : null;
    if (modo === "caja" && cajas === null) return null;
    const credito = m.credito === true;
    return { ...base, piezas, costo, precio, lista: lista ?? precio, modo, ...(cajas ? { cajas } : {}), ...(envio ? { envio } : {}),
      ...(credito ? { credito, cliente: txt(m.cliente, 60), pagado: m.pagado === true, ...(m.pagado === true ? { pagadoEn: day(m.pagadoEn) } : {}) } : {}) };
  }
  return { ...base, piezas, costo, motivo: txt(m.motivo, 40) || "Otro" };
}

export default async (req, context) => {
  try {
    const store = getStore({ name: "catmarket-inventario", consistency: "strong" });
    const body = req.method === "POST" ? await req.json().catch(() => null) : null;
    if (body && body.op === "pedido") return await nuevoPedido(req, body, store, context);

    if (!(await authorized(req))) return json({ error: "No autorizado" }, 401);
    const data = (await store.get(KEY, { type: "json" })) || { movs: [], updated: 0 };
    const ped = (await store.get(PED_KEY, { type: "json" })) || { list: [] };
    const out = () => json({ ...data, pedidos: ped.list });
    const yo = txt(req.headers.get("x-push-ep"), 1000), aviso = txt(body && body.aviso, 300);
    const conAviso = m => ({ ...m, body: m.body + (aviso ? " | " + aviso : "") });

    if (req.method === "GET") return out();
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
    if (!body) return json({ error: "Solicitud vacía" }, 400);

    if (body.op === "pushKey") return json({ key: (await pushCfg(store)).pub });
    if (body.op === "pushSub") {
      const s = body.sub || {}, k = s.keys || {}, endpoint = String(s.endpoint || "");
      if (!PUSH_OK.test(endpoint) || endpoint.length > 1000 || !k.p256dh || !k.auth) return json({ error: "Este navegador no dio una suscripción válida" }, 400);
      const cfg = await pushCfg(store);
      cfg.subs = cfg.subs.filter(x => x.endpoint !== endpoint).slice(-19);
      cfg.subs.push({ endpoint, keys: { p256dh: txt(k.p256dh, 200), auth: txt(k.auth, 60) }, nombre: txt(body.nombre, 40) || "Teléfono", creado: Date.now() });
      await store.setJSON(PUSH_KEY, cfg);
      return json({ ok: true, n: cfg.subs.length });
    }
    if (body.op === "pushOff") {
      const cfg = await pushCfg(store), ep = String(body.endpoint || "");
      cfg.subs = cfg.subs.filter(x => x.endpoint !== ep);
      await store.setJSON(PUSH_KEY, cfg);
      return json({ ok: true, n: cfg.subs.length });
    }
    if (body.op === "pushTest") {
      const res = await avisar(store, req, { title: "🔔 Avisos activados", body: "Aquí te llegarán las ventas, los cambios de stock y los pedidos de la web.", tag: "prueba" }, "", String(body.endpoint || ""));
      return json({ ok: res.some(x => x.status >= 200 && x.status < 300), status: res.map(x => x.status) });
    }

    if (body.op === "pedidoOk" || body.op === "pedidoNo") {
      const i = ped.list.findIndex(p => p.id === txt(body.id, 40));
      if (i < 0) return json({ error: "Ese pedido ya no está pendiente" }, 404);
      if (body.op === "pedidoOk") {
        const nuevos = (Array.isArray(body.movs) ? body.movs : []).slice(0, 60).map(cleanMov);
        if (!nuevos.length || nuevos.some(m => !m || m.tipo !== "venta")) return json({ error: "Datos incompletos" }, 400);
        if (data.movs.length + nuevos.length > MAX_MOVS) return json({ error: "Historial lleno: descarga el respaldo y limpia" }, 400);
        data.movs.push(...nuevos);
        data.updated = Date.now();
        await store.setJSON(KEY, data);
      }
      const pd = ped.list.splice(i, 1)[0];
      await store.setJSON(PED_KEY, ped);
      if (body.op === "pedidoOk") {
        const v = data.movs.slice(-pd.items.length), tot = v.reduce((a, m) => a + m.piezas * m.precio + (m.envio || 0), 0);
        await luego(context, avisar(store, req, conAviso({ title: `✅ Pedido web confirmado · ${pesos(tot)}${v[0] && v[0].credito ? " (fiado)" : ""}`, body: lineaItems(pd.items) }), yo));
      }
      return out();
    }

    let msg = null;
    if (body.op === "add") {
      const mov = cleanMov(body.mov);
      if (!mov) return json({ error: "Datos incompletos" }, 400);
      if (data.movs.length >= MAX_MOVS) return json({ error: "Historial lleno: descarga el respaldo y limpia" }, 400);
      data.movs.push(mov);
      msg = conAviso(msgMov(mov));
    } else if (body.op === "del") {
      const id = txt(body.id, 40);
      const quitado = data.movs.find(m => m.id === id);
      if (!quitado) return json({ error: "Ese movimiento ya no existe" }, 404);
      data.movs = data.movs.filter(m => m.id !== id);
      const q = msgMov(quitado);
      msg = { title: "🗑️ Se borró un movimiento", body: `${q.title.replace(/^\S+ /, "")} · ${q.body} (${quitado.fecha})` };
    } else if (body.op === "pagar") {
      const v = data.movs.find(m => m.id === txt(body.id, 40) && m.tipo === "venta" && m.credito);
      if (!v) return json({ error: "Esa venta a crédito ya no existe" }, 404);
      v.pagado = body.pagado !== false;
      if (v.pagado) v.pagadoEn = day(body.fecha); else delete v.pagadoEn;
      if (v.pagado) msg = { title: `💵 Te pagaron ${pesos((v.modo === "caja" ? v.cajas : v.piezas) * v.precio + (v.envio || 0))}`, body: `${v.cliente || "Venta a crédito"} · ${v.producto || v.pid}` };
    } else if (body.op === "restore") {
      if (!Array.isArray(body.movs)) return json({ error: "Respaldo inválido" }, 400);
      data.movs = body.movs.slice(0, MAX_MOVS).map(cleanMov).filter(Boolean);
      msg = { title: "♻️ Inventario restaurado", body: `Se cargó un respaldo con ${data.movs.length} movimientos` };
    } else {
      return json({ error: "Operación desconocida" }, 400);
    }

    data.updated = Date.now();
    await store.setJSON(KEY, data);
    if (msg) await luego(context, avisar(store, req, msg, yo));
    return out();
  } catch (e) {
    return json({ error: "Error del servidor" }, 500);
  }
};
