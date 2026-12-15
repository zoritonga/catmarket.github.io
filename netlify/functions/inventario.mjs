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

// Pedido público desde la tienda: precios y productos se validan contra el catálogo.
async function nuevoPedido(req, body, store) {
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

export default async (req) => {
  try {
    const store = getStore({ name: "catmarket-inventario", consistency: "strong" });
    const body = req.method === "POST" ? await req.json().catch(() => null) : null;
    if (body && body.op === "pedido") return await nuevoPedido(req, body, store);

    if (!(await authorized(req))) return json({ error: "No autorizado" }, 401);
    const data = (await store.get(KEY, { type: "json" })) || { movs: [], updated: 0 };
    const ped = (await store.get(PED_KEY, { type: "json" })) || { list: [] };
    const out = () => json({ ...data, pedidos: ped.list });

    if (req.method === "GET") return out();
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
    if (!body) return json({ error: "Solicitud vacía" }, 400);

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
      ped.list.splice(i, 1);
      await store.setJSON(PED_KEY, ped);
      return out();
    }

    if (body.op === "add") {
      const mov = cleanMov(body.mov);
      if (!mov) return json({ error: "Datos incompletos" }, 400);
      if (data.movs.length >= MAX_MOVS) return json({ error: "Historial lleno: descarga el respaldo y limpia" }, 400);
      data.movs.push(mov);
    } else if (body.op === "del") {
      const id = txt(body.id, 40);
      const before = data.movs.length;
      data.movs = data.movs.filter(m => m.id !== id);
      if (data.movs.length === before) return json({ error: "Ese movimiento ya no existe" }, 404);
    } else if (body.op === "pagar") {
      const v = data.movs.find(m => m.id === txt(body.id, 40) && m.tipo === "venta" && m.credito);
      if (!v) return json({ error: "Esa venta a crédito ya no existe" }, 404);
      v.pagado = body.pagado !== false;
      if (v.pagado) v.pagadoEn = day(body.fecha); else delete v.pagadoEn;
    } else if (body.op === "restore") {
      if (!Array.isArray(body.movs)) return json({ error: "Respaldo inválido" }, 400);
      data.movs = body.movs.slice(0, MAX_MOVS).map(cleanMov).filter(Boolean);
    } else {
      return json({ error: "Operación desconocida" }, 400);
    }

    data.updated = Date.now();
    await store.setJSON(KEY, data);
    return out();
  } catch (e) {
    return json({ error: "Error del servidor" }, 500);
  }
};
