// Inventario privado de Cat Market: compras por caja, ventas a precio real y salidas.
// Vive en /.netlify/functions/inventario y NUNCA es público: cada llamada valida la misma
// contraseña del panel contra /api/products?auth=1, así no hay que configurar nada nuevo.
import { getStore } from "@netlify/blobs";

const KEY = "movimientos";
const MAX_MOVS = 20000;
const okKeys = new Map(); // huella de contraseña -> vence (ms)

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
    if (!(await authorized(req))) return json({ error: "No autorizado" }, 401);
    const store = getStore({ name: "catmarket-inventario", consistency: "strong" });
    const data = (await store.get(KEY, { type: "json" })) || { movs: [], updated: 0 };

    if (req.method === "GET") return json(data);
    if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

    const body = await req.json().catch(() => null);
    if (!body) return json({ error: "Solicitud vacía" }, 400);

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
    return json(data);
  } catch (e) {
    return json({ error: "Error del servidor" }, 500);
  }
};
