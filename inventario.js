/* Cat Market · Inventario
   Cajas cerradas (surtidas) y piezas sueltas por sabor, venta por caja o por pieza,
   costo y ganancia, envíos y ventas a crédito. Se carga después del script del panel
   (usa KEY, products, toast, showLock, openPanel, esc, saveSoon y render del panel). */
(() => {
  if (document.getElementById("inv")) return;
  const INV = "/.netlify/functions/inventario";
  const LOW = 3, SURT = "Surtido";

  /* ---------------- estilos ---------------- */
  const CSS = `
#invPush.btn-on{border-color:rgba(61,220,151,.55);color:#3DDC97}
.inv{background:linear-gradient(135deg,rgba(61,220,151,.10),rgba(255,185,56,.05) 45%,var(--surface) 75%)}
.inv .hs-fire{background:rgba(61,220,151,.14)}
.inv-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:16px}
.inv-kpi{position:relative;background:var(--bg-2);border:1px solid var(--line);border-radius:18px;padding:14px 16px;min-width:0;text-align:left;color:inherit;font:inherit}
.inv-kpi::before{content:attr(data-ic);position:absolute;right:12px;top:10px;font-size:1.1rem}
.inv-kpi span{display:block;color:var(--muted);font-size:.76rem;font-weight:600;padding-right:26px}
.inv-kpi b{display:block;font:800 clamp(1.15rem,4.4vw,1.55rem) var(--display);letter-spacing:-.03em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.inv-kpi small{display:block;color:var(--dim);font-size:.72rem;margin-top:2px}
.inv-kpi.g b{color:var(--ok)}
.inv-kpi.due b{color:#FFC27A}
button.inv-kpi{cursor:pointer}
button.inv-kpi:hover{border-color:var(--line-2)}
.inv-acts{display:flex;gap:6px;flex-wrap:wrap}
.inv-h3{font:800 1.05rem var(--display);margin:22px 0 10px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.inv-h3 small{font:600 .76rem var(--font);color:var(--dim)}
.inv-empty{color:var(--muted);font-size:.86rem;padding:14px;border:1px dashed var(--line-2);border-radius:14px;text-align:center}
/* formulario */
.inv-form{margin-top:14px;padding:16px;border:1px solid var(--line-2);border-radius:18px;background:var(--bg-2)}
.inv-tabs{display:flex;overflow-x:auto;gap:6px;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px;width:max-content;max-width:100%;margin-bottom:14px}
.inv-tabs button,.inv-seg button{border:0;background:none;border-radius:999px;padding:8px 16px;font-weight:700;font-size:.82rem;color:var(--muted);white-space:nowrap}
.inv-tabs button[aria-selected="true"],.inv-seg button[aria-pressed="true"]{background:var(--grad);color:#1a1206}
.inv-seg{display:flex;gap:4px;background:var(--surface);border:1px solid var(--line-2);border-radius:12px;padding:4px;min-height:44px}
.inv-seg button{flex:1;border-radius:9px}
.inv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.inv-grid label,.inv-grid .lbl{display:grid;gap:6px;font-size:.76rem;font-weight:700;color:var(--muted);align-content:start}
.inv-grid .w2{grid-column:span 2}
.inv-grid .full{grid-column:1/-1}
.inv-grid>*{min-width:0}
.inv-flv .fr>span{min-width:0;overflow-wrap:break-word;line-height:1.25}
.inv-flv .fr>span small{display:block;font-size:.72rem}
.inv-flv .fr .inv-step{flex:none}
.inv-grid input,.inv-grid select{width:100%;background:var(--surface);border:1px solid var(--line-2);border-radius:12px;padding:11px 12px;font-size:.95rem;font-weight:600;color:var(--text);min-height:44px}
.inv-grid input:focus,.inv-grid select:focus{border-color:var(--amber);outline:none}
.inv-step{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px}
.inv-step input{text-align:center}
.inv-step button{min-height:44px;border-radius:12px;border:1px solid var(--line-2);background:var(--surface-2);font:800 1.2rem var(--display);color:var(--text)}
.inv-step button:hover{border-color:var(--amber);color:var(--amber)}
.inv-step.sm{grid-template-columns:36px 56px 36px}
.inv-step.sm button,.inv-step.sm input{min-height:36px;padding:4px}
.inv-chk{display:flex!important;align-items:center;gap:10px!important;min-height:44px;padding:0 12px;border:1px solid var(--line-2);border-radius:12px;background:var(--surface);color:var(--text)!important;font-size:.88rem!important;cursor:pointer;align-self:end}
.inv-chk input{width:20px!important;height:20px;min-height:0!important;accent-color:var(--amber)}
.inv-flv{display:grid;gap:6px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px}
.inv-flv .fr{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--text);font-size:.88rem;font-weight:600}
.inv-flv .fr small{color:var(--dim);font-weight:600}
.inv-flv .tot{font-size:.8rem;color:var(--muted);font-weight:600;padding-top:6px;border-top:1px solid var(--line)}
.inv-flv .tot.bad{color:#FF8A9B}
.inv-flv .add{padding-top:8px;border-top:1px solid var(--line)}
.inv-flv .add input{flex:1;min-width:0;min-height:40px;background:var(--bg-2);border:1px solid var(--line-2);border-radius:10px;padding:8px 10px;color:var(--text);font-weight:600;font-size:.88rem}
.inv-flv .add input:focus{border-color:var(--amber);outline:none}
.inv-sum{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}
.inv-sum p{font-size:.88rem;color:var(--muted)}
.inv-sum p b{color:var(--text);font-variant-numeric:tabular-nums}
.inv-sum .up{color:var(--ok)}.inv-sum .down{color:#FF8A9B}.inv-sum .note{color:#FFC27A}
.inv-sum .spacer{flex:1}
.inv-err{color:#FF8A9B;font-size:.84rem;font-weight:600;min-height:1.2em;margin-top:8px}
/* tarjetas */
.inv-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
.ic{display:flex;flex-direction:column;gap:12px;background:linear-gradient(180deg,var(--surface-2),var(--surface) 60%);border:1px solid var(--line);border-radius:22px;padding:16px}
.ic.low{border-color:rgba(255,185,56,.45)}.ic.out{border-color:rgba(255,79,106,.4)}
.ic-top{display:flex;align-items:center;gap:12px}
.ic-img{flex:none;width:56px;height:56px;border-radius:16px;background:radial-gradient(circle at 50% 35%,rgba(255,185,56,.22),rgba(255,255,255,.03) 70%);display:grid;place-items:center;overflow:hidden;font:800 1.1rem var(--display);color:var(--amber)}
.ic-img img{width:100%;height:100%;object-fit:contain;padding:4px}
.ic-name{min-width:0;flex:1}
.ic-name b{display:block;font:800 1.15rem var(--display);letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ic-pill{display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:.72rem;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(61,220,151,.12);color:var(--ok)}
.ic-pill::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.ic.low .ic-pill{background:rgba(255,185,56,.14);color:var(--amber)}
.ic.out .ic-pill{background:rgba(255,79,106,.14);color:#FF8A9B}
.ic.none .ic-pill{background:rgba(163,159,176,.12);color:var(--muted)}
.ic-stock{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.ic-stock div{background:var(--bg-2);border:1px solid var(--line);border-radius:16px;padding:10px 6px;text-align:center}
.ic-stock b{display:block;font:800 1.7rem/1 var(--display);font-variant-numeric:tabular-nums}
.ic-stock span{display:block;margin-top:4px;color:var(--muted);font-size:.72rem;font-weight:600}
.ic-stock .box b{color:#9DB8FF}
.ic-stock .tot{background:rgba(255,185,56,.08);border-color:rgba(255,185,56,.3)}
.ic-stock .tot b{color:var(--amber)}
.ic.out .ic-stock .tot b{color:#FF8A9B}
.ic-flv{border:1px solid var(--line);border-radius:14px;overflow:hidden}
.ic-flv table{width:100%;border-collapse:collapse;font-size:.8rem}
.ic-flv th{text-align:left;color:var(--dim);font-weight:700;font-size:.68rem;text-transform:uppercase;letter-spacing:.04em;padding:7px 10px;background:rgba(255,255,255,.03)}
.ic-flv td{padding:6px 10px;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}
.ic-flv th+th,.ic-flv td+td{text-align:right;width:76px;white-space:nowrap}
.ic-flv td.z{color:var(--dim)}
.ic-flv .none{padding:10px;color:var(--dim);font-size:.78rem}
.ic-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0}
.ic-grid div{border-radius:14px;padding:10px 12px;background:rgba(255,255,255,.025);border:1px solid var(--line)}
.ic-grid dt{color:var(--muted);font-size:.72rem;font-weight:600;display:flex;align-items:center;gap:6px}
.ic-grid dd{margin:2px 0 0;font:800 1.15rem var(--display);font-variant-numeric:tabular-nums}
.ic-grid dd small{font:600 .7rem var(--font);color:var(--dim);margin-left:3px}
.ic-grid dd.g{color:var(--ok)}.ic-grid dd.r{color:#FF8A9B}
.ic-grid .sub{display:block;color:var(--dim);font-size:.7rem;margin-top:1px}
.ic-pen{margin-left:auto;border:1px solid var(--line-2);background:var(--surface-2);border-radius:999px;padding:2px 9px;font-size:.68rem;font-weight:700;color:var(--amber)}
.ic-pvf{display:flex;gap:6px;margin-top:6px}
.ic-pvf input{flex:1;min-width:0;background:var(--surface);border:1px solid var(--amber);border-radius:10px;padding:8px 10px;font:800 1.05rem var(--display);color:var(--text)}
.ic .inv-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:auto}
.ic .inv-acts .btn{min-height:42px;padding-inline:8px;white-space:nowrap}
/* pedidos de la web */
.inv-ped{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:12px}
.ipd{display:grid;gap:10px;padding:14px;border-radius:18px;background:rgba(120,160,255,.06);border:1px solid rgba(120,160,255,.3)}
.ipd .ipd-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ipd .ipd-h b{font:800 1rem var(--display)}
.ipd .ipd-h small{color:var(--dim);font-size:.76rem}
.ipd .amt{margin-left:auto;font:800 1.15rem var(--display);color:#9DB8FF;font-variant-numeric:tabular-nums}
.ipd .tag{font-size:.7rem;font-weight:800;padding:2px 9px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line-2)}
.ipd .pr{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:var(--surface);border:1px solid var(--line)}
.ipd .pr>span{flex:1;min-width:0;font-size:.86rem;font-weight:600;overflow-wrap:break-word}
.ipd .pr small{display:block;color:var(--dim);font-weight:600;font-size:.74rem}
.ipd .pr small.bad{color:#FF8A9B}
.ipd .pr label,.ipd .pf label{display:flex;align-items:center;gap:4px;font-size:.74rem;color:var(--muted);font-weight:700}
.ipd input{width:84px;min-height:38px;background:var(--bg-2);border:1px solid var(--line-2);border-radius:10px;padding:6px 8px;color:var(--text);font-weight:700;font-variant-numeric:tabular-nums}
.ipd input:focus{border-color:var(--amber);outline:none}
.ipd .pf{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ipd .acts{display:grid;grid-template-columns:2fr 1fr 1fr;gap:6px}
.ipd .acts .btn{min-height:42px;padding-inline:8px;white-space:nowrap}
/* por cobrar e historial */
.inv-due{display:grid;gap:6px}
.inv-due .row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(255,194,122,.06);border:1px solid rgba(255,194,122,.25);font-size:.86rem}
.inv-due .row b{display:block}
.inv-due .row small{color:var(--dim)}
.inv-due .amt{font:800 1.05rem var(--display);color:#FFC27A;font-variant-numeric:tabular-nums}
.inv-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:22px}
.inv-bar .spacer{flex:1}
.inv-bar select{background:var(--surface-2);border:1px solid var(--line-2);border-radius:999px;padding:8px 14px;font-weight:600;font-size:.82rem}
.inv-log{display:grid;gap:6px;margin-top:10px}
.inv-mov{display:grid;grid-template-columns:58px 104px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line);font-size:.84rem}
.inv-mov time{color:var(--dim);font-variant-numeric:tabular-nums;font-size:.78rem}
.inv-mov .t{font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.03em;padding:3px 8px;border-radius:999px;text-align:center;white-space:nowrap}
.inv-mov .t.venta{background:rgba(61,220,151,.12);color:var(--ok)}
.inv-mov .t.compra{background:rgba(255,185,56,.12);color:var(--amber)}
.inv-mov .t.ajuste,.inv-mov .t.abrir{background:rgba(120,160,255,.14);color:#9DB8FF}
.inv-mov .t.salida{background:rgba(163,159,176,.14);color:var(--muted)}
.inv-mov .d{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inv-mov .d small{color:var(--dim)}
.inv-mov .m{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.inv-mov .m small{display:block;font-size:.72rem}
.inv-mov .down{color:#FF8A9B}.inv-mov .up{color:var(--ok)}.inv-mov .due{color:#FFC27A}
.inv-tag{display:inline-block;font-size:.66rem;font-weight:800;padding:1px 7px;border-radius:999px;margin-left:4px;vertical-align:1px}
.inv-tag.due{background:rgba(255,194,122,.15);color:#FFC27A}
.inv-tag.ok{background:rgba(61,220,151,.12);color:var(--ok)}
@media (max-width:760px){
  .inv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .inv-rows{grid-template-columns:1fr}
  .inv-tabs{display:grid;grid-template-columns:1fr 1fr;width:100%;border-radius:18px}
  .hs-top .inv-acts{width:100%}.hs-top .inv-acts .btn{flex:1}
  .inv-grid .w2{grid-column:auto}
  #iSum{width:100%}.inv-sum .spacer{display:none}.inv-sum .btn{flex:1}
  .inv-mov{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"t d x" "f m m"}
  .inv-mov .t{grid-area:t}.inv-mov .d{grid-area:d}.inv-mov time{grid-area:f}.inv-mov .m{grid-area:m}.inv-mov .x{grid-area:x}
  .inv-due .row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"a b" "c c"}
  .inv-due .row .btn{grid-column:1/-1}
}`;

  /* ---------------- estructura ---------------- */
  const HTML = `
  <section class="hs inv" id="inv" aria-label="Inventario">
    <div class="hs-top">
      <div class="hs-title"><span class="hs-fire" aria-hidden="true">📦</span><div><h2>Inventario</h2><p id="invState">Cargando…</p></div></div>
      <div class="inv-acts">
        <button class="btn btn-primary" type="button" data-inv-open="venta">+ Registrar venta</button>
        <button class="btn" type="button" data-inv-open="compra">+ Entró caja</button>
        <button class="btn" type="button" id="invPush" aria-label="Avisos en este teléfono">🔕 Activar avisos</button>
      </div>
    </div>
    <div class="inv-kpis">
      <div class="inv-kpi" data-ic="📦"><span>Stock</span><b id="kStock">0</b><small id="kStockS">—</small></div>
      <div class="inv-kpi" data-ic="🛍️"><span id="kVentaL">Vendido este mes</span><b id="kVenta">$0</b><small id="kVentaS">—</small></div>
      <div class="inv-kpi g" data-ic="📈"><span id="kGanL">Ganancia este mes</span><b id="kGan">$0</b><small id="kGanS">—</small></div>
      <button class="inv-kpi due" type="button" data-ic="⏳" id="kDueBtn"><span>Por cobrar</span><b id="kDue">$0</b><small id="kDueS">Nadie te debe</small></button>
    </div>
    <form class="inv-form hidden" id="invForm" novalidate>
      <div class="inv-tabs" role="tablist" aria-label="Tipo de movimiento">
        <button type="button" role="tab" data-inv-tab="venta" aria-selected="true">Venta</button>
        <button type="button" role="tab" data-inv-tab="compra" aria-selected="false">Entró caja</button>
        <button type="button" role="tab" data-inv-tab="salida" aria-selected="false">Salida sin venta</button>
        <button type="button" role="tab" data-inv-tab="ajuste" aria-selected="false">Ajustar stock</button>
      </div>
      <div class="inv-grid" id="iFields"></div>
      <div class="inv-sum">
        <div id="iSum"></div>
        <div class="spacer"></div>
        <button class="btn" type="button" id="iCancel">Cancelar</button>
        <button class="btn btn-primary" type="submit" id="iSave">Guardar</button>
      </div>
      <div class="inv-err" id="iErr" role="alert"></div>
    </form>
    <div id="invPedWrap">
      <h3 class="inv-h3">🛒 Pedidos de la web <span id="invPedN"></span> <small>llegan solos cuando alguien envía su carrito por WhatsApp · no cuentan en el stock hasta que los confirmes</small></h3>
      <div class="inv-ped" id="invPed"></div>
    </div>
    <h3 class="inv-h3">Stock por producto <small>cajas cerradas y piezas sueltas, por sabor · aviso cuando quedan ${LOW} o menos</small></h3>
    <div class="inv-rows" id="invRows"></div>
    <div id="invDueWrap" class="hidden">
      <h3 class="inv-h3">⏳ Por cobrar <small>ventas a crédito que faltan por pagar</small></h3>
      <div class="inv-due" id="invDue"></div>
    </div>
    <div class="inv-bar">
      <h3 class="inv-h3" style="margin:0">Movimientos</h3>
      <div class="spacer"></div>
      <select id="invMes" aria-label="Mes"></select>
      <button class="btn btn-sm" type="button" id="invCsv">Descargar para Excel</button>
    </div>
    <div class="inv-log" id="invLog"></div>
  </section>`;

  document.head.insertAdjacentHTML("beforeend", `<style id="invCss">${CSS}</style>`);
  const hsEl = document.getElementById("hs");
  if (hsEl) hsEl.insertAdjacentHTML("beforebegin", HTML);
  else document.querySelector("main").insertAdjacentHTML("afterbegin", HTML);

  /* ---------------- utilidades ---------------- */
  let movs = [], pedidos = [], loaded = false, mode = "venta", vmode = "pieza", cmode = "caja", mes = "";
  const $i = s => document.querySelector(s);
  const apply = d => { movs = Array.isArray(d.movs) ? d.movs : []; if (Array.isArray(d.pedidos)) pedidos = d.pedidos; };
  const h = v => (typeof esc === "function" ? esc(v) : String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"));
  const money = n => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("es-MX");
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const mesNom = m => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleDateString("es-MX", { month: "long", year: "numeric" }); };
  const prods = () => (typeof products !== "undefined" && Array.isArray(products) ? products : []);
  const prodById = id => prods().find(p => p.id === id);
  const pz = n => n + (n === 1 ? " pieza" : " piezas");
  const cj = n => n + (n === 1 ? " caja" : " cajas");
  const unidades = m => (m.modo === "caja" ? m.cajas : m.piezas);
  const totalVenta = m => unidades(m) * m.precio;
  const ganVenta = m => totalVenta(m) - m.piezas * m.costo;
  const debe = m => m.tipo === "venta" && m.credito && !m.pagado;
  const delMes = m => m.fecha.slice(0, 7) === mes;
  const listaTxt = o => Object.entries(o).filter(([, q]) => q).map(([s, q]) => s + " " + q).join(", ");

  async function call(method, body) {
    let r;
    try { r = await fetch(INV, { method, headers: { "content-type": "application/json", "x-admin-key": KEY, "x-push-ep": miEp() }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" }); }
    catch (_) { throw new Error("Sin conexión. Revisa tu internet e intenta de nuevo."); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { showLock(); throw new Error("Sesión vencida. Entra de nuevo."); }
    if (r.status === 404 && !d.error) throw new Error("Falta publicar la función de inventario en Netlify.");
    if (!r.ok) throw new Error(d.error || "Error " + r.status);
    return d;
  }

  /* ---------------- cálculo del stock ----------------
     Cada producto tiene: cajas cerradas (cada una con su mezcla de sabores) y piezas sueltas por sabor.
     Vender piezas de un sabor que solo está en caja cerrada abre la caja más antigua que lo trae. */
  function calc() {
    const by = {};
    const P = (id, nom) => by[id] || (by[id] = { id, nombre: nom || id, cajas: [], sueltas: {}, entr: 0, costoTot: 0, porCaja: 10, abiertas: 0 });
    const add = (o, k, n) => { o[k] = (o[k] || 0) + n; if (!o[k]) delete o[k]; };
    const abrir = (r, i = 0) => { const [b] = r.cajas.splice(i, 1); if (!b) return false; for (const [s, q] of Object.entries(b.comp)) add(r.sueltas, s, q); r.abiertas++; return true; };
    const sacar = (r, sabor, n) => {
      let left = n;
      const tomar = k => { const t = Math.min(r.sueltas[k] || 0, left); if (t > 0) { add(r.sueltas, k, -t); left -= t; } };
      const keys = () => (sabor ? [sabor] : Object.keys(r.sueltas));
      keys().forEach(k => left && tomar(k));
      while (left > 0) {
        const i = sabor ? r.cajas.findIndex(b => b.comp[sabor]) : 0;
        if (i < 0 || !abrir(r, i)) break;
        keys().forEach(k => left && tomar(k));
      }
      if (left > 0 && sabor) [SURT, ...Object.keys(r.sueltas)].forEach(k => left && tomar(k));
      while (left > 0 && r.cajas.length) { abrir(r, 0); Object.keys(r.sueltas).forEach(k => left && tomar(k)); }
      if (left > 0) add(r.sueltas, sabor || SURT, -left);
    };
    const mezcla = (comp, porCaja, sabor) => {
      const c = {}; let suma = 0;
      for (const [s, q] of Object.entries(comp || {})) if (q > 0) { c[s] = q; suma += q; }
      if (!suma) return { [sabor || SURT]: porCaja };
      if (suma < porCaja) c[SURT] = (c[SURT] || 0) + porCaja - suma;
      return c;
    };
    for (const m of movs) {
      const r = P(m.pid, m.producto);
      if (m.tipo === "compra") {
        const pc = m.porCaja || 10, nb = m.cajas || 0;
        if (nb) r.porCaja = pc;
        if (m.sab && Object.keys(m.sab).length) { // piezas por sabor (total): se reparten parejo entre las cajas, lo que sobra queda suelto
          const cajas = Array.from({ length: nb }, () => ({})), cap = nb * pc; let i = 0;
          for (const [s, q] of Object.entries(m.sab)) for (let k = 0; k < q; k++, i++) { if (i < cap) { const b = cajas[i % nb]; b[s] = (b[s] || 0) + 1; } else add(r.sueltas, s, 1); }
          cajas.forEach((b, k) => { const f = pc - Object.values(b).reduce((a, q) => a + q, 0); if (f > 0) b[SURT] = (b[SURT] || 0) + f; r.cajas.push({ id: m.id + "#" + k, comp: b }); });
        } else {
          const comp = mezcla(m.comp, pc, m.sabor);
          for (let k = 0; k < nb; k++) r.cajas.push({ id: m.id + "#" + k, comp: { ...comp } });
          const suelt = m.piezas - nb * pc;
          if (suelt > 0) add(r.sueltas, m.sabor || SURT, suelt);
        }
        r.entr += m.piezas; r.costoTot += m.piezas * m.costo;
      } else if (m.tipo === "abrir") abrir(r, 0);
      else if (m.tipo === "venta") {
        if (m.modo === "caja") for (let k = 0; k < m.cajas; k++) { if (!r.cajas.shift()) sacar(r, "", r.porCaja); }
        else sacar(r, m.sabor, m.piezas);
      } else if (m.tipo === "salida") sacar(r, m.sabor, m.piezas);
      else if (m.tipo === "ajuste") {
        const ds = m.dSueltas && Object.keys(m.dSueltas).length ? m.dSueltas : (m.piezas && !m.dCajas ? { [m.sabor || SURT]: m.piezas } : {});
        const pc = m.porCaja || r.porCaja;
        if (m.dCajas > 0) for (let k = 0; k < m.dCajas; k++) r.cajas.push({ id: m.id + "#" + k, comp: { [SURT]: pc } });
        if (m.dCajas < 0) r.cajas.splice(0, -m.dCajas);
        for (const [s, d] of Object.entries(ds)) add(r.sueltas, s, d);
        const neto = (m.dCajas || 0) * pc + Object.values(ds).reduce((a, d) => a + d, 0); // pasar piezas de un sabor a otro no es compra
        if (neto > 0) { r.entr += neto; r.costoTot += neto * m.costo; }
      }
    }
    for (const p of prods()) { const r = P(p.id, p.nombre); r.nombre = p.nombre; r.lista = p.precio; }
    for (const r of Object.values(by)) {
      r.cerradas = r.cajas.length;
      r.enCajas = r.cajas.reduce((s, b) => s + Object.values(b.comp).reduce((a, q) => a + q, 0), 0);
      r.nSueltas = Object.values(r.sueltas).reduce((a, q) => a + Math.max(0, q), 0);
      r.stock = r.enCajas + r.nSueltas;
      r.prom = r.entr ? r.costoTot / r.entr : 0;
      r.sabores = {};
      for (const [s, q] of Object.entries(r.sueltas)) if (q > 0) (r.sabores[s] ||= { s: 0, c: 0 }).s += q;
      for (const b of r.cajas) for (const [s, q] of Object.entries(b.comp)) (r.sabores[s] ||= { s: 0, c: 0 }).c += q;
    }
    return by;
  }

  /* ---------------- pintar ---------------- */
  function render() {
    if (!loaded) return;
    const by = calc();
    const list = Object.values(by).filter(r => r.entr || prodById(r.id))
      .sort((a, b) => (b.stock > 0) - (a.stock > 0) || a.nombre.localeCompare(b.nombre));
    const tot = list.reduce((s, r) => s + r.stock, 0), cerr = list.reduce((s, r) => s + r.cerradas, 0), suel = list.reduce((s, r) => s + r.nSueltas, 0);
    const valor = list.reduce((s, r) => s + r.stock * r.prom, 0);
    const vm = movs.filter(m => m.tipo === "venta" && delMes(m));
    const ingreso = vm.reduce((s, m) => s + totalVenta(m), 0), envios = vm.reduce((s, m) => s + (m.envio || 0), 0);
    const gan = vm.reduce((s, m) => s + ganVenta(m), 0);
    const nPz = vm.reduce((s, m) => s + m.piezas, 0);
    const sal = movs.filter(m => m.tipo === "salida" && delMes(m)).reduce((s, m) => s + m.piezas * m.costo, 0);
    const deudas = movs.filter(debe), porCobrar = deudas.reduce((s, m) => s + totalVenta(m) + (m.envio || 0), 0);
    const esEste = mes === today().slice(0, 7);
    const low = list.filter(r => r.entr && r.stock > 0 && r.stock <= LOW).length, out = list.filter(r => r.entr && r.stock <= 0).length;

    $i("#kStock").textContent = pz(tot);
    $i("#kStockS").textContent = tot ? `${cj(cerr)} cerradas · ${suel} sueltas · ${money(valor)} invertido` : "Registra la primera caja";
    $i("#kVentaL").textContent = esEste ? "Vendido este mes" : "Vendido en " + mesNom(mes);
    $i("#kVenta").textContent = money(ingreso + envios);
    $i("#kVentaS").textContent = pz(nPz) + (envios ? " · " + money(envios) + " de envíos" : "");
    $i("#kGanL").textContent = esEste ? "Ganancia este mes" : "Ganancia en " + mesNom(mes);
    $i("#kGan").textContent = money(gan + envios - sal);
    $i("#kGanS").textContent = ingreso ? Math.round((gan / ingreso) * 100) + "% de margen" + (sal ? " · −" + money(sal) + " en salidas" : "") : "—";
    $i("#kDue").textContent = money(porCobrar);
    $i("#kDueS").textContent = deudas.length ? deudas.length + (deudas.length === 1 ? " venta a crédito" : " ventas a crédito") : "Nadie te debe";
    $i("#invState").textContent = !movs.length ? "Sin movimientos todavía · empieza con “Entró caja”"
      : [pedidos.length && pedidos.length + (pedidos.length === 1 ? " pedido web por confirmar" : " pedidos web por confirmar"), out && out + " agotado" + (out > 1 ? "s" : ""), low && low + " con poco stock", deudas.length && money(porCobrar) + " por cobrar"].filter(Boolean).join(" · ") || "Todo en orden";
    renderPedidos(by);

    $i("#invRows").innerHTML = list.length ? list.map(card).join("") : '<div class="inv-empty">Agrega productos al catálogo para empezar a llevar su stock.</div>';

    $i("#invDueWrap").classList.toggle("hidden", !deudas.length);
    $i("#invDue").innerHTML = deudas.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).map(m => {
      const f = new Date(m.fecha + "T12:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" });
      return `<div class="row"><div><b>${h(m.cliente || "Sin nombre")}</b><small>${f} · ${h(m.producto)} · ${m.modo === "caja" ? cj(m.cajas) : pz(m.piezas) + (m.sabor ? " " + h(m.sabor) : "")}</small></div><span class="amt">${money(totalVenta(m) + (m.envio || 0))}</span><button class="btn btn-sm btn-primary" type="button" data-pay="${h(m.id)}">Marcar pagado</button></div>`;
    }).join("");

    const meses = [...new Set([today().slice(0, 7), ...movs.map(m => m.fecha.slice(0, 7))])].sort().reverse();
    $i("#invMes").innerHTML = meses.map(m => `<option value="${m}" ${m === mes ? "selected" : ""}>${mesNom(m)}</option>`).join("");
    const log = movs.filter(delMes).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
    $i("#invLog").innerHTML = log.length ? log.map(movRow).join("") : `<div class="inv-empty">Sin movimientos en ${mesNom(mes)}.</div>`;
  }

  function disponible(r, sabor) {
    if (!r) return 0;
    const c = k => (r.sabores[k] ? r.sabores[k].s + r.sabores[k].c : 0);
    return sabor ? c(sabor) + (sabor === SURT ? 0 : c(SURT)) : r.stock;
  }
  function faltantes(pd, by) { // suma lo pedido por producto/sabor y lo compara con el stock
    const pedido = {};
    for (const it of pd.items) { const k = it.pid + "|" + it.sabor; pedido[k] = (pedido[k] || 0) + it.q; }
    const tot = {};
    for (const it of pd.items) tot[it.pid] = (tot[it.pid] || 0) + it.q;
    const f = [];
    for (const [k, q] of Object.entries(pedido)) { const [id, s] = k.split("|"); const hay = disponible(by[id], s); if (q > hay) f.push(`${(by[id] || {}).nombre || id}${s ? " " + s : ""}: piden ${q}, hay ${Math.max(0, hay)}`); }
    for (const [id, q] of Object.entries(tot)) { const hay = by[id] ? by[id].stock : 0; if (q > hay && !f.some(x => x.startsWith((by[id] || {}).nombre || id))) f.push(`${(by[id] || {}).nombre || id}: piden ${q}, hay ${Math.max(0, hay)}`); }
    return f;
  }
  function stockTxt(r, sabor) {
    const c = k => (r && r.sabores[k] ? r.sabores[k].s + r.sabores[k].c : 0);
    if (!sabor || sabor === SURT) return "hay " + (sabor ? c(SURT) : r ? r.stock : 0);
    return "hay " + c(sabor) + (c(SURT) ? ` (+${c(SURT)} ${SURT.toLowerCase()})` : "");
  }
  function renderPedidos(by) {
    const box = $i("#invPed");
    $i("#invPedN").textContent = pedidos.length ? "(" + pedidos.length + ")" : "";
    if (box.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return; // no borrar lo que estás escribiendo
    if (!pedidos.length) { box.innerHTML = '<div class="inv-empty">No hay pedidos por confirmar. Cada vez que alguien toque “Enviar pedido por WhatsApp” en la página, su pedido aparece aquí solo (el panel revisa cada minuto).</div>'; return; }
    box.innerHTML = pedidos.slice().sort((a, b) => a.creado - b.creado).map(pd => {
      const d = new Date(pd.creado), cuando = d.toLocaleDateString("es-MX", { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
      const filas = pd.items.map((it, i) => {
        const hay = disponible(by[it.pid], it.sabor), falta = it.q > hay;
        return `<div class="pr"><span>${it.q} × ${h(it.producto)}<small class="${falta ? "bad" : ""}">${it.sabor ? h(it.sabor) + " · " : ""}${falta ? "⚠ solo hay " + Math.max(0, hay) : stockTxt(by[it.pid], it.sabor)}</small></span><label>$<input type="number" inputmode="decimal" min="0" step="1" value="${it.precio}" data-pp="${i}" aria-label="Precio por pieza de ${h(it.producto)}"></label></div>`;
      }).join("");
      return `<article class="ipd" data-ped="${h(pd.id)}"><div class="ipd-h"><b>Pedido web</b><span class="tag">${pd.entrega === "delivery" ? "🛵 Delivery" : "🏪 Pickup"}</span><small>${cuando}</small><span class="amt" data-ptot>${money(pd.total)}</span></div>${filas}
        <div class="pf"><label>Envío cobrado $<input type="number" inputmode="decimal" min="0" step="1" placeholder="0" data-penv aria-label="Envío cobrado"></label></div>
        <div class="acts"><button class="btn btn-primary" type="button" data-pok>✓ Confirmar venta</button><button class="btn" type="button" data-pfiado>Fiado</button><button class="btn btn-danger" type="button" data-pno>Descartar</button></div></article>`;
    }).join("");
  }
  function totPedido(card) {
    const pd = pedidos.find(p => p.id === card.dataset.ped); if (!pd) return;
    const t = pd.items.reduce((a, it, i) => a + it.q * (Number(card.querySelector(`[data-pp="${i}"]`).value) || 0), 0) + (Number(card.querySelector("[data-penv]").value) || 0);
    card.querySelector("[data-ptot]").textContent = money(t);
  }
  async function resolverPedido(card, accion) {
    const pd = pedidos.find(p => p.id === card.dataset.ped); if (!pd) return;
    if (accion === "no") {
      if (!confirm("¿Descartar este pedido? No se registra ninguna venta.")) return;
      try { const d = await call("POST", { op: "pedidoNo", id: pd.id }); apply(d); render(); toast("Pedido descartado"); } catch (ex) { toast(ex.message, true); }
      return;
    }
    const by = calc(), precios = pd.items.map((_, i) => Number(card.querySelector(`[data-pp="${i}"]`).value));
    if (pd.items.some((_, i) => card.querySelector(`[data-pp="${i}"]`).value === "") || precios.some(p => !(p >= 0))) { toast("Pon el precio de cada producto.", true); return; }
    const envio = Number(card.querySelector("[data-penv]").value) || 0;
    const falta = faltantes(pd, by);
    if (falta.length && !confirm("No alcanza el stock:\n• " + falta.join("\n• ") + "\n\nRegistra primero la entrada (o corrige en Editar stock) para que las cuentas queden exactas.\n¿Confirmar de todos modos?")) return;
    let cliente = "";
    if (accion === "fiado") { cliente = (prompt("¿Quién debe este pedido?") || "").trim(); if (!cliente) return; }
    const total = pd.items.reduce((a, it, i) => a + it.q * precios[i], 0) + envio;
    if (!confirm(`¿Confirmar venta${cliente ? " fiada a " + cliente : ""} por ${money(total)}?\nSe descuenta del stock.`)) return;
    const movsNuevos = pd.items.map((it, i) => ({ tipo: "venta", modo: "pieza", pid: it.pid, producto: it.producto, sabor: it.sabor, piezas: it.q,
      costo: Math.round(((by[it.pid] || {}).prom || 0) * 100) / 100, precio: precios[i], lista: it.lista, fecha: today(),
      nota: "Pedido web · " + (pd.entrega === "delivery" ? "delivery" : "pickup"), ...(i === 0 && envio > 0 ? { envio } : {}), ...(cliente ? { credito: true, cliente } : {}) }));
    card.querySelectorAll("button").forEach(b => (b.disabled = true));
    try { const d = await call("POST", { op: "pedidoOk", id: pd.id, movs: movsNuevos, aviso: avisoTras(movsNuevos) }); apply(d); mes = today().slice(0, 7); render(); toast(cliente ? "Pedido confirmado como fiado" : "Pedido confirmado · stock actualizado"); }
    catch (ex) { toast(ex.message, true); card.querySelectorAll("button").forEach(b => (b.disabled = false)); }
  }

  function card(r) {
    const p = prodById(r.id) || {};
    const cls = !r.entr ? " none" : r.stock <= 0 ? " out" : r.stock <= LOW ? " low" : "";
    const pill = !r.entr ? "Sin registrar" : r.stock <= 0 ? "Agotado" : r.stock <= LOW ? "Quedan pocas" : "Con stock";
    const vMes = movs.filter(m => m.tipo === "venta" && m.pid === r.id && delMes(m));
    const vTodas = movs.filter(m => m.tipo === "venta" && m.pid === r.id);
    const gMes = vMes.reduce((s, m) => s + ganVenta(m), 0), nMes = vMes.reduce((s, m) => s + m.piezas, 0), nTodas = vTodas.reduce((s, m) => s + m.piezas, 0);
    const porPieza = r.lista && r.entr ? r.lista - r.prom : 0;
    const ini = h((r.nombre || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase());
    const sab = Object.entries(r.sabores).sort((a, b) => (a[0] === SURT) - (b[0] === SURT) || a[0].localeCompare(b[0]));
    const tabla = sab.length ? `<table><thead><tr><th>Sabor</th><th>Sueltas</th><th>En cajas</th></tr></thead><tbody>${sab.map(([s, q]) =>
      `<tr><td>${h(s)}</td><td class="${q.s ? "" : "z"}">${q.s}</td><td class="${q.c ? "" : "z"}">${q.c}</td></tr>`).join("")}</tbody></table>`
      : `<div class="none">${r.entr ? "Sin piezas" : "Aún no registras cajas de este producto"}</div>`;
    return `<article class="ic${cls}" data-pid="${h(r.id)}">
      <header class="ic-top">
        <span class="ic-img">${p.imagen ? `<img src="${h(p.imagen)}" alt="" loading="lazy">` : ini}</span>
        <div class="ic-name"><b>${h(r.nombre || r.id)}</b><span class="ic-pill">${pill}</span></div>
      </header>
      <div class="ic-stock">
        <div class="box"><b>${r.cerradas}</b><span>${r.cerradas === 1 ? "caja cerrada" : "cajas cerradas"}</span></div>
        <div><b>${r.nSueltas}</b><span>${r.nSueltas === 1 ? "pieza suelta" : "piezas sueltas"}</span></div>
        <div class="tot"><b>${Math.max(0, r.stock)}</b><span>piezas en total</span></div>
      </div>
      <div class="ic-flv">${tabla}</div>
      <dl class="ic-grid">
        <div><dt>💸 Precio de compra</dt><dd>${r.entr ? money(r.prom) : "—"}<small>c/u</small></dd><span class="sub">${r.entr ? money(r.prom * r.porCaja) + " la caja" : "aún sin compras"}</span></div>
        <div class="ic-pv"><dt>🏷️ Precio de venta ${p.id ? `<button type="button" class="ic-pen" data-pv aria-label="Cambiar precio de venta de ${h(r.nombre)}">✏️ Cambiar</button>` : ""}</dt><dd>${r.lista ? money(r.lista) : "—"}<small>pieza</small></dd><span class="sub">${r.lista ? money(r.lista * r.porCaja) + " la caja" : "—"}</span></div>
        <div><dt>🛍️ Vendidas este mes</dt><dd>${nMes}<small>${nMes === 1 ? "pieza" : "piezas"}</small></dd><span class="sub">${nTodas} en total</span></div>
        <div><dt>📈 Ganancia este mes</dt><dd class="${gMes < 0 ? "r" : "g"}">${money(gMes)}</dd><span class="sub">${porPieza ? "ganas " + money(porPieza) + " por pieza" : "—"}</span></div>
      </dl>
      <footer class="inv-acts">
        <button class="btn btn-primary" type="button" data-q="venta" ${r.stock > 0 ? "" : "disabled"}>Vender</button>
        <button class="btn" type="button" data-q="compra">+ Caja</button>
        <button class="btn" type="button" data-open-box ${r.cerradas ? "" : "disabled"}>Abrir caja</button>
        <button class="btn" type="button" data-q="ajuste">Editar stock</button>
      </footer>
    </article>`;
  }

  function movRow(m) {
    const f = new Date(m.fecha + "T12:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" });
    const nom = h(m.producto || (prodById(m.pid) || {}).nombre || m.pid);
    let det = "", mon = "";
    if (m.tipo === "venta") {
      det = (m.modo === "caja" ? cj(m.cajas) + " completa" + (m.cajas > 1 ? "s" : "") : pz(m.piezas) + (m.sabor ? " · " + h(m.sabor) : ""))
        + (m.credito ? ` <span class="inv-tag ${m.pagado ? "ok" : "due"}">${m.pagado ? "✓ Pagado" : "⏳ Fiado"}${m.cliente ? " · " + h(m.cliente) : ""}</span>` : "");
      const dif = m.precio - m.lista;
      mon = `<span class="${debe(m) ? "due" : ""}">${money(totalVenta(m) + (m.envio || 0))}</span><small>${m.envio ? "envío " + money(m.envio) + " · " : ""}${unidades(m) > 1 ? money(m.precio) + (m.modo === "caja" ? " c/caja · " : " c/u · ") : ""}${dif ? `<span class="${dif < 0 ? "down" : "up"}">${dif < 0 ? "−" : "+"}${money(Math.abs(dif))} vs tienda</span>` : "precio de tienda"}</small>`;
    } else if (m.tipo === "compra") {
      const sabTxt = m.sab && Object.keys(m.sab).length ? ` <small>· ${h(listaTxt(m.sab))}</small>` : m.comp && Object.keys(m.comp).length ? ` <small>· cada una: ${h(listaTxt(m.comp))}</small>` : "";
      det = (m.cajas ? cj(m.cajas) + " de " + m.porCaja : pz(m.piezas) + " sueltas") + sabTxt;
      mon = `${money(m.piezas * m.costo)}<small>${money(m.costo)} c/u</small>`;
    } else if (m.tipo === "abrir") { det = "1 caja abierta → piezas sueltas"; mon = ""; }
    else if (m.tipo === "ajuste") {
      const ds = m.dSueltas && Object.keys(m.dSueltas).length ? m.dSueltas : (m.piezas ? { [m.sabor || SURT]: m.piezas } : {});
      const partes = [m.dCajas ? (m.dCajas > 0 ? "+" : "−") + cj(Math.abs(m.dCajas)) : "", ...Object.entries(ds).map(([s, d]) => (d > 0 ? "+" : "−") + Math.abs(d) + " " + s)].filter(Boolean);
      det = "conteo corregido <small>· " + h(partes.join(", ")) + "</small>";
    } else { det = pz(m.piezas) + (m.sabor ? " · " + h(m.sabor) : ""); mon = `${h(m.motivo)}<small>costo ${money(m.piezas * m.costo)}</small>`; }
    const t = { venta: "🛍️ Venta", compra: "📦 Entrada", salida: "↩️ Salida", ajuste: "✏️ Ajuste", abrir: "🔓 Abrió caja" }[m.tipo];
    const pay = debe(m) ? `<button class="btn btn-sm" type="button" data-pay="${h(m.id)}">Cobrar</button>` : "";
    return `<div class="inv-mov"><time>${f}</time><span class="t ${m.tipo}">${t}</span><span class="d" title="${h(m.nota)}">${nom} · ${det}${m.nota ? ` <small>— ${h(m.nota)}</small>` : ""}${m.por ? ` <small class="inv-por">· ${h(m.por)}</small>` : ""}</span><span class="m">${mon}${pay}</span><button class="btn btn-sm icon btn-danger x" type="button" data-del="${h(m.id)}" aria-label="Borrar movimiento" title="Borrar">✕</button></div>`;
  }

  /* ---------------- formulario ---------------- */
  const f = $i("#invForm");
  const step = (id, val, min, label, extra = "") => `<div class="lbl ${extra}"><label for="${id}">${label}</label><div class="inv-step"><button type="button" data-st="-1" aria-label="Restar uno">−</button><input id="${id}" type="number" inputmode="numeric" min="${min}" step="1" value="${val}"><button type="button" data-st="1" aria-label="Sumar uno">+</button></div></div>`;
  const flvRow = (s, val, min, nota = "") => `<div class="fr"><span>${h(s)}${nota ? ` <small>${nota}</small>` : ""}</span><div class="inv-step sm"><button type="button" data-st="-1" aria-label="Restar uno de ${h(s)}">−</button><input type="number" inputmode="numeric" min="${min}" step="1" value="${val}" data-flv="${h(s)}" aria-label="${h(s)}"><button type="button" data-st="1" aria-label="Sumar uno de ${h(s)}">+</button></div></div>`;
  const cur = () => calc()[$i("#iProd") ? $i("#iProd").value : ""] || { stock: 0, prom: 0, cerradas: 0, nSueltas: 0, sabores: {}, sueltas: {}, porCaja: 10 };
  const saboresDe = pid => { const p = prodById(pid); return p ? p.sabores.map(s => s.n).filter(Boolean) : []; };
  const addRow = () => `<div class="fr add"><input id="iNewFlv" maxlength="30" placeholder="Sabor nuevo" aria-label="Sabor nuevo (también se agrega a la tienda)" title="También se agrega a la tienda"><button type="button" class="btn btn-sm" data-addflv>+ Agregar</button></div>`;
  const saborOpts = (pid, r, txt) => {
    const todos = [...new Set([...saboresDe(pid), ...Object.keys(r.sabores)])].sort((a, b) => (a === SURT) - (b === SURT) || a.localeCompare(b));
    return todos.map(s => { const q = r.sabores[s]; return `<option value="${h(s)}">${h(s)} — ${q ? txt(q) : "sin contar (sale de " + SURT + ")"}</option>`; }).join("");
  };
  const val = id => { const el = $i(id); return el ? el.value : ""; };
  const num = id => Number(val(id)) || 0;

  function fields(keep = {}) {
    const pid = keep.pid || val("#iProd") || (prods()[0] || {}).id || "";
    const p = prodById(pid) || {};
    const r = calc()[pid] || { cerradas: 0, sueltas: {}, sabores: {}, porCaja: 10, prom: 0, stock: 0 };
    const prodSel = `<label class="w2">Producto<select id="iProd">${prods().map(x => `<option value="${h(x.id)}" ${x.id === pid ? "selected" : ""}>${h(x.nombre)}</option>`).join("")}</select></label>`;
    const fecha = `<label>Fecha<input id="iFecha" type="date" value="${keep.fecha || today()}"></label>`;
    const nota = `<label class="w2">Nota (opcional)<input id="iNota" maxlength="160" placeholder="Cliente, promoción, proveedor…" value="${h(keep.nota || "")}"></label>`;
    let html = prodSel;
    if (mode === "venta") {
      const opts = saborOpts(pid, r, q => `${q.s} sueltas${q.c ? " + " + q.c + " en cajas" : ""}`);
      html += `<div class="lbl">¿Qué vendiste?<div class="inv-seg" role="group" aria-label="Qué vendiste"><button type="button" data-vm="pieza" aria-pressed="${vmode === "pieza"}">Piezas</button><button type="button" data-vm="caja" aria-pressed="${vmode === "caja"}">Caja completa</button></div></div>`;
      if (vmode === "pieza") html += `<label>Sabor<select id="iSabor"><option value="">Sin especificar</option>${opts}</select></label>` + step("iPiezas", keep.piezas || 1, 1, "Piezas");
      else html += step("iCajasV", keep.cajas || 1, 1, `Cajas (tienes ${r.cerradas} cerradas)`);
      const precio = keep.precio ?? (vmode === "caja" ? (p.precio || 0) * r.porCaja : p.precio || "");
      html += `<label>${vmode === "caja" ? "Precio al que se vendió (por caja)" : "Precio al que se vendió (c/u)"}<input id="iPrecio" type="number" inputmode="decimal" min="0" step="0.5" value="${precio}"></label>`;
      html += `<label class="inv-chk"><input id="iEnvioOn" type="checkbox" ${keep.envioOn ? "checked" : ""}> Se cobró envío</label>`;
      html += `<label id="lEnvio" class="${keep.envioOn ? "" : "hidden"}">Cuánto se cobró de envío ($)<input id="iEnvio" type="number" inputmode="decimal" min="0" step="1" placeholder="Ej. 50" value="${keep.envio || ""}"></label>`;
      html += `<label class="inv-chk"><input id="iCredOn" type="checkbox" ${keep.credOn ? "checked" : ""}> Fiado (falta que pague)</label>`;
      html += `<label id="lCliente" class="${keep.credOn ? "" : "hidden"}">¿Quién debe?<input id="iCliente" maxlength="60" placeholder="Nombre del cliente" value="${h(keep.cliente || "")}"></label>`;
    } else if (mode === "compra") {
      const sab = saboresDe(pid);
      html += `<div class="lbl">¿Qué entró?<div class="inv-seg" role="group" aria-label="Qué entró"><button type="button" data-cm="caja" aria-pressed="${cmode === "caja"}">Cajas cerradas</button><button type="button" data-cm="suelta" aria-pressed="${cmode === "suelta"}">Piezas sueltas</button></div></div>`;
      if (cmode === "caja") {
        html += step("iCajas", keep.cajas || 1, 1, "Cajas que entraron");
        html += `<label>Piezas por caja<input id="iPorCaja" type="number" inputmode="numeric" min="1" step="1" value="${keep.porCaja || r.porCaja || 10}"></label>`;
      }
      html += `<label>Costo por pieza ($)<input id="iCosto" type="number" inputmode="decimal" min="0" step="0.5" placeholder="Ej. 280" value="${keep.costo || (r.prom ? Math.round(r.prom * 100) / 100 : "")}"></label>`;
      html += `<div class="lbl full">${cmode === "caja" ? `¿Cuántas piezas de cada sabor entraron? <small style="font-weight:600;color:var(--dim)">(sumando todas las cajas; lo que no pongas queda como “${SURT}”)</small>` : "¿Cuántas piezas sueltas de cada sabor entraron?"}<div class="inv-flv" id="iComp">${sab.map(s => flvRow(s, (keep.comp || {})[s] || 0, 0)).join("")}${addRow()}<div class="tot" id="iCompTot"></div></div></div>`;
    } else if (mode === "salida") {
      const opts = saborOpts(pid, r, q => `${q.s + q.c} en stock`);
      html += `<label>Sabor<select id="iSabor"><option value="">Sin especificar</option>${opts}</select></label>` + step("iPiezas", 1, 1, "Piezas");
      html += `<label>Motivo<select id="iMotivo"><option>Uso propio</option><option>Regalo / cortesía</option><option>Dañado / defectuoso</option><option>Otro</option></select></label>`;
    } else {
      const sab = [...new Set([...saboresDe(pid), ...Object.keys(r.sueltas)])].sort((a, b) => (a === SURT) - (b === SURT) || a.localeCompare(b));
      if (!sab.includes(SURT)) sab.push(SURT);
      html += step("iCajasR", keep.cajasR !== undefined && keep.cajasR !== "" ? keep.cajasR : r.cerradas, 0, "Cajas cerradas que tienes");
      html += `<label>Costo por pieza ($) <small style="font-weight:600;color:var(--dim)">para lo que agregues</small><input id="iCosto" type="number" inputmode="decimal" min="0" step="0.5" value="${r.prom ? Math.round(r.prom * 100) / 100 : ""}"></label>`;
      html += `<div class="lbl full">Piezas sueltas que tienes, por sabor <small style="font-weight:600;color:var(--dim)">(pon el número real que cuentas; si una caja cerrada trae otros sabores, ábrela y corrige aquí)</small><div class="inv-flv" id="iSuel">${sab.map(s => flvRow(s, keep.suel && s in keep.suel ? keep.suel[s] : Math.max(0, r.sueltas[s] || 0), 0, `ahora ${Math.max(0, r.sueltas[s] || 0)}`)).join("")}${addRow()}</div></div>`;
    }
    if (mode !== "ajuste") html += fecha;
    html += nota;
    $i("#iFields").innerHTML = html;
    summary();
  }

  function setMode(m) {
    mode = m;
    f.querySelectorAll("[data-inv-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.invTab === m)));
    $i("#iSave").textContent = { venta: "Guardar venta", compra: "Guardar entrada", salida: "Guardar salida", ajuste: "Guardar stock" }[m];
    $i("#iErr").textContent = "";
    fields({ pid: val("#iProd"), fecha: val("#iFecha"), nota: val("#iNota") });
  }

  function open(m, pid) {
    if (!loaded) { toast("El inventario aún no carga.", true); return; }
    f.classList.remove("hidden");
    mode = m; vmode = "pieza"; cmode = "caja";
    f.querySelectorAll("[data-inv-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.invTab === m)));
    $i("#iSave").textContent = { venta: "Guardar venta", compra: "Guardar entrada", salida: "Guardar salida", ajuste: "Guardar stock" }[m];
    $i("#iErr").textContent = "";
    fields({ pid: pid || val("#iProd") });
    f.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => { const el = pid ? f.querySelector("#iFields input, #iFields select:not(#iProd)") : $i("#iProd"); if (el) el.focus(); }, 250);
  }

  const leerMapa = sel => { const o = {}; f.querySelectorAll(sel + " [data-flv]").forEach(i => { o[i.dataset.flv] = Math.max(0, Math.round(Number(i.value) || 0)); }); return o; };

  function plan() { // qué haría la venta/salida con el stock actual
    const r = cur(), sabor = val("#iSabor");
    if (mode === "venta" && vmode === "caja") { const n = Math.round(num("#iCajasV")); return { ok: n >= 1 && n <= r.cerradas, piezas: n * r.porCaja, falta: n > r.cerradas, abre: 0, r }; }
    const n = Math.round(num("#iPiezas"));
    const cuenta = k => (r.sabores[k] ? r.sabores[k].s + r.sabores[k].c : 0);
    const disp = sabor ? cuenta(sabor) + (sabor === SURT ? 0 : cuenta(SURT)) : r.stock;
    const sueltas = k => (r.sabores[k] ? r.sabores[k].s : 0);
    const suel = sabor ? sueltas(sabor) + (sabor === SURT ? 0 : sueltas(SURT)) : r.nSueltas;
    return { ok: n >= 1 && n <= disp, piezas: n, falta: n > disp, disp, abre: n > suel && r.cerradas > 0, r };
  }

  function summary() {
    const el = $i("#iSum"); if (!el) return;
    const r = cur();
    if (mode === "compra") {
      const c = num("#iCosto"), comp = leerMapa("#iComp"), suma = Object.values(comp).reduce((a, q) => a + q, 0), tot = $i("#iCompTot");
      if (cmode === "caja") {
        const n = Math.round(num("#iCajas")), pc = Math.round(num("#iPorCaja")) || 10, cap = n * pc;
        if (tot) { tot.textContent = suma > cap ? `Pusiste ${suma} piezas y ${cj(n)} traen ${cap}: quita ${suma - cap}.` : suma ? `Repartidas ${suma} de ${cap}${suma < cap ? ` · las ${cap - suma} restantes quedan como “${SURT}”` : " ✓"}` : `Todo queda como “${SURT}”`; tot.classList.toggle("bad", suma > cap); }
        el.innerHTML = `<p><b>${cj(n)}</b> = <b>${pz(cap)}</b> · invertiste <b>${money(cap * c)}</b>${c ? ` · ${money(c * pc)} por caja` : ""} · quedarán <b>${r.cerradas + n}</b> cajas cerradas</p>`;
      } else {
        if (tot) { tot.textContent = suma ? `Total: ${pz(suma)}` : "Pon cuántas entraron de cada sabor"; tot.classList.remove("bad"); }
        el.innerHTML = `<p><b>${pz(suma)}</b> sueltas · invertiste <b>${money(suma * c)}</b> · quedarán <b>${r.nSueltas + suma}</b> sueltas</p>`;
      }
    } else if (mode === "ajuste") {
      const cajas = Math.round(num("#iCajasR")), suel = leerMapa("#iSuel");
      const cambios = [cajas !== r.cerradas ? `cajas ${r.cerradas} → <b>${cajas}</b>` : "", ...Object.entries(suel).filter(([s, q]) => q !== (r.sueltas[s] || 0)).map(([s, q]) => `${h(s)} ${Math.max(0, r.sueltas[s] || 0)} → <b>${q}</b>`)].filter(Boolean);
      el.innerHTML = `<p>${cambios.length ? "Cambios: " + cambios.join(" · ") : "Sin cambios todavía"}</p>`;
    } else {
      const pl = plan(), pr = num("#iPrecio");
      if (mode === "venta") {
        const unid = vmode === "caja" ? Math.round(num("#iCajasV")) : pl.piezas, p = prodById(val("#iProd")) || {}, lista = vmode === "caja" ? (p.precio || 0) * r.porCaja : p.precio || 0;
        const env = $i("#iEnvioOn") && $i("#iEnvioOn").checked ? num("#iEnvio") : 0, gan = unid * pr - pl.piezas * r.prom, dif = pr - lista;
        el.innerHTML = `<p>Total <b>${money(unid * pr + env)}</b>${env ? ` (incluye envío ${money(env)})` : ""}`
          + (r.prom ? ` · ganancia <b class="${gan < 0 ? "down" : "up"}">${money(gan)}</b>` : ` · <span class="down">sin costo registrado</span>`)
          + (dif && lista ? ` · <span class="${dif < 0 ? "down" : "up"}">${dif < 0 ? "−" : "+"}${money(Math.abs(dif))} vs tienda (${money(lista)})</span>` : "")
          + ($i("#iCredOn") && $i("#iCredOn").checked ? ` · <span class="note">queda por cobrar</span>` : "")
          + (pl.falta ? ` · <span class="down">no alcanza el stock</span>` : pl.abre ? ` · <span class="note">se abrirá una caja</span>` : "") + `</p>`;
      } else el.innerHTML = `<p>Sale del stock a costo <b>${money(pl.piezas * r.prom)}</b>${pl.falta ? ` · <span class="down">no alcanza el stock</span>` : pl.abre ? ` · <span class="note">se abrirá una caja</span>` : ""}</p>`;
    }
  }

  async function guardar(mov, okMsg) {
    const btn = $i("#iSave"); btn.disabled = true;
    try {
      const d = await call("POST", { op: "add", mov, aviso: avisoTras([mov]) });
      apply(d); mes = (mov.fecha || today()).slice(0, 7);
      f.classList.add("hidden"); render();
      const r = calc()[mov.pid] || {};
      toast(`${okMsg} · ${mov.producto}: ${r.cerradas || 0} cajas cerradas + ${r.nSueltas || 0} sueltas`);
    } catch (ex) { $i("#iErr").textContent = ex.message; }
    finally { btn.disabled = false; }
  }

  function submit(e) {
    e.preventDefault();
    const err = $i("#iErr"); err.textContent = "";
    const pid = val("#iProd"), p = prodById(pid), r = cur();
    if (!p) { err.textContent = "Elige un producto."; return; }
    const base = { tipo: mode, pid, producto: p.nombre, fecha: val("#iFecha") || today(), nota: val("#iNota").trim() };
    if (mode === "compra") {
      const c = val("#iCosto"), sab = Object.fromEntries(Object.entries(leerMapa("#iComp")).filter(([, q]) => q > 0)), suma = Object.values(sab).reduce((a, q) => a + q, 0);
      if (c === "" || Number(c) < 0) { err.textContent = "Pon el costo por pieza (lo que te costó cada vape)."; $i("#iCosto").focus(); return; }
      if (cmode === "suelta") {
        if (!suma) { err.textContent = "Pon cuántas piezas de cada sabor entraron."; return; }
        return guardar({ ...base, piezas: suma, cajas: 0, porCaja: r.porCaja || 10, costo: Number(c), sab }, "Entrada guardada");
      }
      const n = Math.round(num("#iCajas")), pc = Math.round(num("#iPorCaja")) || 10;
      if (n < 1) { err.textContent = "Pon cuántas cajas entraron."; return; }
      if (suma > n * pc) { err.textContent = `Los sabores suman ${suma} piezas y ${cj(n)} traen ${n * pc}.`; return; }
      return guardar({ ...base, piezas: n * pc, cajas: n, porCaja: pc, costo: Number(c), sab }, "Entrada guardada");
    }
    if (mode === "ajuste") {
      const cajas = Math.round(num("#iCajasR")), suel = leerMapa("#iSuel"), dSueltas = {};
      for (const [s, q] of Object.entries(suel)) { const d = q - (r.sueltas[s] || 0); if (d) dSueltas[s] = d; }
      const dCajas = cajas - r.cerradas;
      if (!dCajas && !Object.keys(dSueltas).length) { err.textContent = "No cambiaste nada."; return; }
      const agrega = dCajas > 0 || Object.values(dSueltas).some(d => d > 0), c = Number(val("#iCosto")) || r.prom || 0;
      if (agrega && !c) { err.textContent = "Pon el costo por pieza para valorar lo que agregas."; $i("#iCosto").focus(); return; }
      return guardar({ ...base, fecha: today(), dCajas, dSueltas, costo: Math.round(c * 100) / 100, porCaja: r.porCaja }, "Stock actualizado");
    }
    const pl = plan();
    if (pl.falta || !pl.ok) { err.textContent = mode === "venta" && vmode === "caja" ? `Solo tienes ${cj(r.cerradas)} cerradas.` : `Solo hay ${pz(pl.disp || 0)} de ese sabor (contando ${SURT}). Registra la caja en “Entró caja” o corrige en “Ajustar stock”.`; return; }
    const sabor = val("#iSabor"), costo = Math.round(r.prom * 100) / 100;
    if (mode === "salida") return guardar({ ...base, sabor, piezas: pl.piezas, costo, motivo: val("#iMotivo") }, "Salida guardada");
    const pr = val("#iPrecio");
    if (pr === "" || Number(pr) < 0) { err.textContent = "Pon el precio al que se vendió."; $i("#iPrecio").focus(); return; }
    const mov = { ...base, modo: vmode, sabor: vmode === "pieza" ? sabor : "", piezas: pl.piezas, costo, precio: Number(pr), lista: vmode === "caja" ? (p.precio || 0) * r.porCaja : p.precio };
    if (vmode === "caja") mov.cajas = Math.round(num("#iCajasV"));
    if ($i("#iEnvioOn").checked) { const ev = Number(val("#iEnvio")); if (!(ev > 0)) { err.textContent = "Pon cuánto se cobró de envío."; $i("#iEnvio").focus(); return; } mov.envio = ev; }
    if ($i("#iCredOn").checked) { const cl = val("#iCliente").trim(); if (!cl) { err.textContent = "Pon quién debe."; $i("#iCliente").focus(); return; } mov.credito = true; mov.cliente = cl; }
    guardar(mov, mov.credito ? "Venta fiada guardada" : "Venta guardada");
  }

  function agregarSabor() {
    const inp = $i("#iNewFlv"), p = prodById(val("#iProd")), n = inp ? inp.value.trim().replace(/\s+/g, " ").slice(0, 30) : "";
    if (!p || !n) { if (inp) inp.focus(); return; }
    const ya = p.sabores.find(x => x.n.toLowerCase() === n.toLowerCase());
    const keep = { pid: p.id, fecha: val("#iFecha"), nota: val("#iNota"), cajas: val("#iCajas"), porCaja: val("#iPorCaja"), costo: val("#iCosto"), comp: $i("#iComp") ? leerMapa("#iComp") : {}, suel: $i("#iSuel") ? leerMapa("#iSuel") : undefined, cajasR: val("#iCajasR") };
    if (!ya) {
      p.sabores.push({ n, d: true });
      if (typeof window.render === "function") window.render();
      if (typeof saveSoon === "function") saveSoon();
      toast(`${n} agregado a ${p.nombre} · también aparece en la tienda`);
    } else toast(`${ya.n} ya existe en ${p.nombre}`);
    fields(keep);
    const el = f.querySelector(`[data-flv="${CSS.escape(ya ? ya.n : n)}"]`); if (el) { el.focus(); el.select(); }
  }

  async function abrirCaja(pid) {
    const r = calc()[pid], p = prodById(pid);
    if (!r || !r.cerradas) return;
    const comp = r.cajas[0].comp;
    if (!confirm(`¿Abrir 1 caja de ${p ? p.nombre : pid}?\nPasan a piezas sueltas: ${listaTxt(comp)}.`)) return;
    try { const d = await call("POST", { op: "add", mov: { tipo: "abrir", pid, producto: p ? p.nombre : pid, fecha: today() } }); apply(d); render(); toast("Caja abierta"); }
    catch (ex) { toast(ex.message, true); }
  }

  async function pagar(id) {
    const m = movs.find(x => x.id === id); if (!m) return;
    if (!confirm(`¿${m.cliente || "El cliente"} ya pagó ${money(totalVenta(m) + (m.envio || 0))}?`)) return;
    try { const d = await call("POST", { op: "pagar", id, pagado: true, fecha: today() }); apply(d); render(); toast("Marcado como pagado"); }
    catch (ex) { toast(ex.message, true); }
  }

  async function del(id) {
    const m = movs.find(x => x.id === id); if (!m) return;
    if (!confirm(`¿Borrar este movimiento?\n${m.producto} (${m.fecha})\nEl stock y las cuentas se recalculan.`)) return;
    try { const d = await call("POST", { op: "del", id }); apply(d); render(); toast("Movimiento borrado"); }
    catch (ex) { toast(ex.message, true); }
  }

  function csv() {
    const head = ["Fecha", "Tipo", "Producto", "Sabor", "Vendido como", "Piezas", "Cajas", "Costo c/u", "Precio de venta", "Precio tienda", "Envío", "Total", "Ganancia", "Fiado", "Cliente", "Pagado", "Motivo", "Nota"];
    const rows = movs.slice().sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado).map(m => [
      m.fecha, { venta: "venta", compra: "entrada", salida: "salida", ajuste: "ajuste", abrir: "abrió caja" }[m.tipo], m.producto, m.sabor || "",
      m.tipo === "venta" ? (m.modo === "caja" ? "caja" : "pieza") : "", m.piezas ?? "", m.cajas || "", m.costo ?? "", m.precio ?? "", m.lista ?? "", m.envio || "",
      m.tipo === "venta" ? totalVenta(m) + (m.envio || 0) : m.tipo === "compra" ? m.piezas * m.costo : "",
      m.tipo === "venta" ? Math.round((ganVenta(m) + (m.envio || 0)) * 100) / 100 : m.tipo === "salida" ? -m.piezas * m.costo : "",
      m.credito ? "sí" : "", m.cliente || "", m.credito ? (m.pagado ? "sí" : "no") : "", m.motivo || "", m.nota || ""]);
    const q = v => { const s = String(v ?? ""); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const blob = new Blob(["﻿" + [head, ...rows].map(r => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "inventario-cat-market-" + today() + ".csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------------- avisos en el teléfono (Web Push) ----------------
     El teléfono que hace el cambio no se avisa a sí mismo; los demás sí. */
  const EPK = "cmInvPushEp";
  const miEp = () => { try { return localStorage.getItem(EPK) || ""; } catch (_) { return ""; } };
  const pushOk = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const keyBytes = k => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((k.length + 3) % 4)), c => c.charCodeAt(0));
  const keyTxt = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const nombreDisp = () => /iPhone/.test(navigator.userAgent) ? "iPhone" : esIOS ? "iPad" : /Android/.test(navigator.userAgent) ? "Android" : /Mac/.test(navigator.userAgent) ? "Mac" : /Windows/.test(navigator.userAgent) ? "Windows" : "Navegador";

  // Lo que queda en stock después del cambio, para que el aviso diga cuánto hay.
  function avisoTras(nuevos) {
    const antes = movs; let by;
    try { movs = antes.concat(nuevos); by = calc(); } finally { movs = antes; }
    return [...new Set(nuevos.map(m => m.pid))].map(id => {
      const r = by[id]; if (!r) return "";
      if (r.stock <= 0) return `🚫 ${r.nombre} se agotó`;
      const m = nuevos.find(x => x.pid === id), sv = m.sabor && m.sabor !== SURT ? r.sabores[m.sabor] : null;
      const sab = m.sabor && m.sabor !== SURT ? ` · ${m.sabor}: ${sv ? sv.s + sv.c : 0}` : "";
      return `${r.stock <= LOW ? "⚠️ " : ""}Quedan ${r.stock} de ${r.nombre} (${r.cerradas} ${r.cerradas === 1 ? "caja" : "cajas"} + ${r.nSueltas} sueltas)${sab}`;
    }).filter(Boolean).join(" · ").slice(0, 300);
  }

  async function miSub() {
    if (!pushOk) return null;
    const reg = await navigator.serviceWorker.getRegistration("/");
    return reg ? reg.pushManager.getSubscription() : null;
  }
  async function pintarPush() {
    const b = $i("#invPush"), s = await miSub().catch(() => null), on = !!s && Notification.permission === "granted";
    b.textContent = on ? "🔔 Avisos activados" : "🔕 Activar avisos";
    b.classList.toggle("btn-on", on);
    return s;
  }
  async function activarPush() {
    if (!pushOk) {
      toast(esIOS && !instalada() ? "En iPhone: abre el panel en Safari → Compartir → “Agregar a inicio”. Entra desde ese ícono y toca “Activar avisos” ahí." : "Este navegador no permite avisos. Usa Chrome o Safari actualizados.", true);
      return;
    }
    if (Notification.permission !== "granted") { // se pide al instante del toque (iPhone lo exige)
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") { toast(permiso === "denied" ? "Los avisos están bloqueados para esta página: actívalos en los ajustes del navegador o del teléfono." : "Sin permiso no te puedo mandar avisos.", true); return; }
    } else {
      const ya = await miSub().catch(() => null);
      if (ya) {
        if (!confirm("¿Apagar los avisos en este teléfono?")) return;
        try { await call("POST", { op: "pushOff", endpoint: ya.endpoint }); } catch (_) {}
        await ya.unsubscribe().catch(() => {});
        try { localStorage.removeItem(EPK); } catch (_) {}
        pintarPush(); toast("Avisos apagados en este teléfono");
        return;
      }
    }
    const b = $i("#invPush"); b.disabled = true; b.textContent = "Activando…";
    try {
      await suscribir(true);
      const t = await call("POST", { op: "pushTest", endpoint: miEp() });
      toast(t.ok ? "🔔 Listo: te mandé un aviso de prueba" : "Se activó, pero el aviso de prueba no llegó (" + (t.status || []).join(",") + ")", !t.ok);
    } catch (ex) { toast(ex.message || "No se pudieron activar los avisos", true); }
    finally { b.disabled = false; pintarPush(); }
  }
  // Registra (o renueva) la suscripción de este teléfono en el servidor.
  async function suscribir(nueva) {
    const reg = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const { key } = await call("POST", { op: "pushKey" });
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && keyTxt(sub.options.applicationServerKey) !== key) { await sub.unsubscribe(); sub = null; }
    if (!sub && !nueva) return;
    sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
    await call("POST", { op: "pushSub", sub: sub.toJSON(), nombre: nombreDisp() });
    try { localStorage.setItem(EPK, sub.endpoint); } catch (_) {}
  }

  async function refrescar(avisoNuevo) {
    if (!loaded || !f.classList.contains("hidden")) return;
    try { const d = await call("GET"); const antes = pedidos.length; apply(d); render(); if (avisoNuevo && pedidos.length > antes) toast("🛒 Llegó un pedido nuevo de la web"); } catch (_) {}
  }

  async function load() {
    $i("#invState").textContent = "Cargando…";
    try { const d = await call("GET"); apply(d); loaded = true; mes = today().slice(0, 7); render(); }
    catch (ex) { $i("#invState").textContent = ex.message; return; }
    if (pushOk && Notification.permission === "granted") suscribir(false).catch(() => {}).then(pintarPush); else pintarPush();
  }

  /* ---------------- eventos ---------------- */
  document.querySelectorAll("[data-inv-open]").forEach(b => b.addEventListener("click", () => open(b.dataset.invOpen)));
  f.querySelectorAll("[data-inv-tab]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.invTab)));
  f.addEventListener("click", e => {
    const st = e.target.closest("[data-st]");
    if (st) { const inp = st.parentElement.querySelector("input"); inp.value = Math.max(Number(inp.min) || 0, (Number(inp.value) || 0) + Number(st.dataset.st)); inp.dispatchEvent(new Event("input", { bubbles: true })); return; }
    if (e.target.closest("[data-addflv]")) { agregarSabor(); return; }
    const cm = e.target.closest("[data-cm]");
    if (cm && cm.dataset.cm !== cmode) { cmode = cm.dataset.cm; fields({ pid: val("#iProd"), fecha: val("#iFecha"), nota: val("#iNota"), costo: val("#iCosto"), comp: leerMapa("#iComp") }); return; }
    const vm = e.target.closest("[data-vm]");
    if (vm && vm.dataset.vm !== vmode) { vmode = vm.dataset.vm; fields({ pid: val("#iProd"), fecha: val("#iFecha"), nota: val("#iNota"), envioOn: $i("#iEnvioOn").checked, envio: val("#iEnvio"), credOn: $i("#iCredOn").checked, cliente: val("#iCliente") }); }
  });
  f.addEventListener("change", e => {
    if (e.target.id === "iProd") fields({ pid: e.target.value, fecha: val("#iFecha"), nota: val("#iNota") });
    if (e.target.id === "iEnvioOn") { $i("#lEnvio").classList.toggle("hidden", !e.target.checked); if (e.target.checked) $i("#iEnvio").focus(); }
    if (e.target.id === "iCredOn") { $i("#lCliente").classList.toggle("hidden", !e.target.checked); if (e.target.checked) $i("#iCliente").focus(); }
    summary();
  });
  f.addEventListener("input", summary);
  f.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "iNewFlv") { e.preventDefault(); agregarSabor(); } });
  f.addEventListener("submit", submit);
  $i("#iCancel").addEventListener("click", () => f.classList.add("hidden"));
  $i("#invMes").addEventListener("change", e => { mes = e.target.value; render(); });
  $i("#invCsv").addEventListener("click", csv);
  $i("#kDueBtn").addEventListener("click", () => { const w = $i("#invDueWrap"); if (!w.classList.contains("hidden")) w.scrollIntoView({ behavior: "smooth", block: "start" }); else toast("Nadie te debe ahorita."); });
  $i("#invPed").addEventListener("click", e => {
    const card = e.target.closest("[data-ped]"); if (!card) return;
    if (e.target.closest("[data-pok]")) resolverPedido(card, "ok");
    else if (e.target.closest("[data-pfiado]")) resolverPedido(card, "fiado");
    else if (e.target.closest("[data-pno]")) resolverPedido(card, "no");
  });
  $i("#invPed").addEventListener("input", e => { const card = e.target.closest("[data-ped]"); if (card) totPedido(card); });
  // Revisa pedidos nuevos cada minuto mientras el panel está abierto
  setInterval(() => { if (!document.hidden) refrescar(true); }, 60000);
  // Cuando llega un aviso con el panel abierto, se actualiza al momento
  if (pushOk) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.inv === "refrescar") refrescar(true); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refrescar(true); });
  $i("#invPush").addEventListener("click", activarPush);
  $i("#invDue").addEventListener("click", e => { const b = e.target.closest("[data-pay]"); if (b) pagar(b.dataset.pay); });
  $i("#invLog").addEventListener("click", e => {
    const pb = e.target.closest("[data-pay]"); if (pb) return pagar(pb.dataset.pay);
    const b = e.target.closest("[data-del]"); if (b) del(b.dataset.del);
  });
  $i("#invRows").addEventListener("click", e => {
    if (e.target.closest("[data-pvx]")) { render(); return; }
    const ob = e.target.closest("[data-open-box]"); if (ob) return abrirCaja(ob.closest("[data-pid]").dataset.pid);
    const pv = e.target.closest("[data-pv]");
    if (pv) {
      const pid = pv.closest("[data-pid]").dataset.pid, p = prodById(pid), box = pv.closest(".ic-pv");
      box.innerHTML = `<dt>🏷️ Nuevo precio por pieza</dt><form class="ic-pvf" data-pvf="${h(pid)}"><input type="number" inputmode="decimal" min="1" step="1" value="${p.precio || ""}" aria-label="Precio de venta de ${h(p.nombre)}"><button class="btn btn-sm btn-primary" type="submit">Guardar</button><button class="btn btn-sm" type="button" data-pvx aria-label="Cancelar">✕</button></form><span class="sub">También cambia el precio en la tienda</span>`;
      const inp = box.querySelector("input"); inp.focus(); inp.select();
      inp.addEventListener("keydown", ev => { if (ev.key === "Escape") render(); });
      return;
    }
    const b = e.target.closest("[data-q]"); if (b) open(b.dataset.q, b.closest("[data-pid]").dataset.pid);
  });
  $i("#invRows").addEventListener("submit", e => {
    const fm = e.target.closest("[data-pvf]"); if (!fm) return;
    e.preventDefault();
    const p = prodById(fm.dataset.pvf), v = Math.round(Number(fm.querySelector("input").value) * 100) / 100;
    if (!p) return;
    if (!(v > 0)) { toast("Pon un precio mayor a $0.", true); return; }
    const antes = p.precio; p.precio = v;
    if (typeof window.render === "function") window.render(); else render();
    if (typeof saveSoon === "function") saveSoon();
    toast(`${p.nombre}: ${money(antes)} → ${money(v)} · publicándose en la tienda`);
  });

  /* se engancha al panel: carga al entrar y se refresca cuando cambia el catálogo */
  const _open = openPanel;
  openPanel = function () { _open.apply(this, arguments); load(); };
  const catRender = window.render;
  if (typeof catRender === "function") window.render = function () { const out = catRender.apply(this, arguments); render(); return out; };
  if (document.getElementById("panel") && !document.getElementById("panel").classList.contains("hidden") && typeof KEY !== "undefined" && KEY) load();
})();
