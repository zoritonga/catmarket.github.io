// Cat Market · API del catálogo (Netlify Function + Netlify Blobs)
// GET  /api/products            -> catálogo, Hot Sale y textos (público)
// GET  /api/products?v=<ver>    -> { unchanged: true } si no hubo cambios
// GET  /api/products?auth=1     -> valida la contraseña del panel (header x-admin-key)
// POST /api/products            -> guarda (requiere x-admin-key). Body: { base, products, hotsale, textos }
// La contraseña se configura en Netlify: Site configuration > Environment variables > ADMIN_PASSWORD
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

const KEY = "catalogo";
const MAX_BYTES = 5.5 * 1024 * 1024; // límite de Netlify Functions (~6 MB por petición)

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function adminPassword() {
  return (globalThis.Netlify?.env?.get("ADMIN_PASSWORD") ?? process.env.ADMIN_PASSWORD ?? "").trim();
}
function isAdmin(req) {
  const pass = adminPassword();
  if (!pass) return false;
  const a = createHash("sha256").update(req.headers.get("x-admin-key") || "").digest();
  const b = createHash("sha256").update(pass).digest();
  return timingSafeEqual(a, b);
}

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore({ name: "cat-market", consistency: "strong" });

  if (req.method === "GET") {
    if (url.searchParams.has("auth")) {
      if (!adminPassword()) return json({ error: "Falta configurar ADMIN_PASSWORD en Netlify." }, 500);
      return isAdmin(req) ? json({ ok: true }) : json({ error: "Contraseña incorrecta" }, 401);
    }
    const data = await store.get(KEY, { type: "json" });
    if (!data) return json({ updated: "0" }); // aún sin guardar: la tienda usa su catálogo integrado
    const v = url.searchParams.get("v");
    if (v && v === data.updated) return json({ unchanged: true, updated: data.updated });
    return json(data);
  }

  if (req.method === "POST") {
    if (!adminPassword()) return json({ error: "Falta configurar ADMIN_PASSWORD en Netlify." }, 500);
    if (!isAdmin(req)) return json({ error: "No autorizado" }, 401);
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return json({ error: "El catálogo es demasiado pesado. Usa fotos más ligeras." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: "JSON inválido" }, 400); }
    if (!body || !Array.isArray(body.products)) return json({ error: "Falta la lista de productos" }, 400);

    const current = await store.get(KEY, { type: "json" });
    const currentVer = current?.updated || "0";
    if (String(body.base ?? "0") !== currentVer) return json({ error: "Conflicto: hubo cambios desde otro dispositivo", updated: currentVer }, 409);

    const updated = String(Date.now());
    const data = {
      updated,
      products: body.products,
      hotsale: body.hotsale && typeof body.hotsale === "object" ? body.hotsale : null,
      textos: body.textos && typeof body.textos === "object" ? body.textos : {},
    };
    await store.setJSON(KEY, data);
    return json({ ok: true, updated });
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/products" };
