/* Cat Market · Panel: estructura tipo app y apartado "Cuenta".
   Ordena el panel en 4 vistas (Inventario, Catálogo, Tienda, Cuenta) con barra lateral en
   computadora y barra inferior en teléfono. Cuenta: perfil, contraseña, administradores y sesión.
   Usa del panel: cuentas, YO, USERS, toast, esc, showLock. Se carga después de inventario.js. */
(() => {
  if (document.getElementById("pn")) return;
  const $ = (s, c = document) => c.querySelector(s);
  const h = v => (typeof esc === "function" ? esc(v) : String(v ?? ""));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const main = $("#panel main");
  if (!main) return;

  /* ---------------- vistas ---------------- */
  const ICON = {
    inv: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    cat: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    tienda: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5h16v1a3 3 0 0 1-5.33 1.9A3 3 0 0 1 12 13.5a3 3 0 0 1-2.67-1.1A3 3 0 0 1 4 10.5z"/><path d="M5.5 13v7h13v-7"/>',
    cuenta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  };
  const VISTAS = [
    { id: "inv", nombre: "Inventario", eye: "Ventas, stock y pedidos" },
    { id: "cat", nombre: "Catálogo", eye: "Lo que ven tus clientes" },
    { id: "tienda", nombre: "Tienda", eye: "Hot Sale, anuncio y textos" },
    { id: "cuenta", nombre: "Cuenta", eye: "Tu perfil y administradores" },
  ];
  const vistaDe = { inv: ["#inv"], cat: ["#warn", ".status", ".tools", "#list", "details"], tienda: ["#hs", "#an", "#txs"], cuenta: ["#cuenta"] };

  const nav = document.createElement("nav");
  nav.id = "pn"; nav.className = "pn"; nav.setAttribute("aria-label", "Secciones del panel");
  nav.innerHTML = `<div class="pn-brand" aria-hidden="true"><span class="pn-logo"></span><b>Cat <i>Market</i></b></div>` +
    VISTAS.map(v => `<button type="button" class="pn-b" data-v="${v.id}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[v.id]}</svg><span>${v.nombre}</span>${v.id === "inv" ? '<i class="pn-badge" id="pnBadge" hidden></i>' : ""}</button>`).join("") +
    `<button type="button" class="pn-me" id="pnMe" aria-label="Tu cuenta"></button>`;
  $("#panel").appendChild(nav);
  const logo = $("header .catlogo"); if (logo) nav.querySelector(".pn-logo").appendChild(logo.cloneNode(true));

  const head = document.createElement("div");
  head.className = "pv-head";
  head.innerHTML = `<p class="pv-eye" id="pvEye"></p><h1 class="pv-t" id="pvT"></h1>`;
  main.prepend(head);

  /* ---------------- apartado Cuenta ---------------- */
  const sec = document.createElement("section");
  sec.id = "cuenta"; sec.className = "cu"; sec.setAttribute("aria-label", "Cuenta");
  sec.innerHTML = `
    <div class="cu-alert hidden" id="cuAlert" role="status"></div>
    <div class="cu-grid">
      <article class="cu-card" id="cuPerfil">
        <div class="cu-h"><span class="cu-av" id="cuAv" aria-hidden="true"></span><div><h2>Tu perfil</h2><p>Así apareces en el historial y en los avisos.</p></div></div>
        <form id="cuPerfilF" class="cu-f">
          <label>Nombre<input name="nombre" maxlength="40" autocomplete="name" required></label>
          <label>Usuario<input name="usuario" maxlength="24" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" required></label>
          <p class="cu-help">Letras minúsculas, números, punto o guion. Es con lo que entras.</p>
          <button class="btn btn-primary" type="submit">Guardar perfil</button>
        </form>
      </article>
      <article class="cu-card" id="cuClave">
        <div class="cu-h"><div><h2>Cambiar contraseña</h2><p>Al cambiarla se cierra tu sesión en tus otros dispositivos.</p></div></div>
        <form id="cuClaveF" class="cu-f">
          <label>Contraseña actual<input name="actual" type="password" autocomplete="current-password" required></label>
          <label>Nueva contraseña<input name="nueva" type="password" minlength="6" autocomplete="new-password" required></label>
          <label>Repite la nueva<input name="otra" type="password" minlength="6" autocomplete="new-password" required></label>
          <button class="btn btn-primary" type="submit">Cambiar contraseña</button>
        </form>
      </article>
      <article class="cu-card cu-wide" id="cuAdmins">
        <div class="cu-h"><div><h2>Administradores</h2><p>Cada quien entra con su propio usuario y contraseña.</p></div></div>
        <ul class="cu-list" id="cuList"></ul>
        <details class="cu-add" id="cuAdd">
          <summary class="btn">+ Agregar administrador</summary>
          <form id="cuAddF" class="cu-f cu-f3">
            <label>Nombre<input name="nombre" maxlength="40" required></label>
            <label>Usuario<input name="usuario" maxlength="24" autocapitalize="none" autocorrect="off" spellcheck="false" required></label>
            <label>Contraseña<input name="clave" type="password" minlength="6" autocomplete="new-password" required></label>
            <button class="btn btn-primary" type="submit">Crear perfil</button>
          </form>
        </details>
      </article>
      <article class="cu-card cu-wide" id="cuSesion">
        <div class="cu-h"><div><h2>Sesión y respaldo</h2><p>Tu sesión se queda abierta en este dispositivo hasta que salgas.</p></div></div>
        <div class="cu-acts" id="cuActs">
          <button class="btn" type="button" id="cuTodo">Cerrar sesión en todos mis dispositivos</button>
        </div>
      </article>
    </div>`;
  main.appendChild(sec);
  // "Descargar respaldo" y "Salir" viven ahora en Cuenta (se mueven con sus eventos intactos)
  const acts = $("#cuActs");
  ["#btnExport", "#btnOut"].forEach(id => { const b = $(id); if (b) { b.classList.remove("btn-sm", "btn-primary"); acts.appendChild(b); } });
  const bOut = $("#btnOut"); if (bOut) { bOut.textContent = "Salir de este dispositivo"; bOut.classList.add("btn-danger"); }

  const marcar = () => Object.entries(vistaDe).forEach(([v, sels]) => sels.forEach(s => document.querySelectorAll("#panel main > " + s).forEach(el => (el.dataset.vista = v))));
  marcar();

  let actual = "";
  function ir(v, animar = true) {
    if (!vistaDe[v]) v = "inv";
    marcar();
    document.body.dataset.v = v;
    nav.querySelectorAll(".pn-b").forEach(b => b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
    const info = VISTAS.find(x => x.id === v);
    const quien = typeof YO !== "undefined" && YO && YO.id !== "maestra" ? YO.nombre.split(" ")[0] : "";
    $("#pvEye").textContent = (quien ? "Hola, " + quien + " · " : "") + info.eye;
    $("#pvT").innerHTML = `<span class="ln"><span>${h(info.nombre)}</span></span>`;
    if (v !== actual) {
      try { localStorage.setItem("cmVista", v); } catch (_) {}
      if (location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
      if (actual && animar) window.scrollTo({ top: 0 });
      if (animar && !reduce.matches) entrar();
    }
    actual = v;
  }
  // Momento insignia de cada vista: el título sube desde su línea y los bloques entran escalonados
  function entrar() {
    const ez = "cubic-bezier(0.16, 1, 0.3, 1)";
    const t = $("#pvT .ln > span");
    if (t && t.animate) t.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], { duration: 900, easing: ez });
    [...main.children].filter(el => el.dataset.vista === document.body.dataset.v && el.offsetParent !== null).slice(0, 6)
      .forEach((el, i) => el.animate && el.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 120 + i * 70, easing: ez, fill: "backwards" }));
  }
  nav.addEventListener("click", e => { const b = e.target.closest(".pn-b"); if (b) ir(b.dataset.v); });
  $("#pnMe").addEventListener("click", () => ir("cuenta"));
  window.addEventListener("hashchange", () => ir(location.hash.slice(1)));

  // Pedidos por confirmar → globito en "Inventario"
  const badge = $("#pnBadge");
  const pintaBadge = () => { const n = parseInt((($("#invPedN") || {}).textContent || "").replace(/\D/g, ""), 10) || 0; badge.hidden = !n; badge.textContent = n; };
  const pn = $("#invPedN"); if (pn) new MutationObserver(pintaBadge).observe(pn, { childList: true, characterData: true, subtree: true });

  /* ---------------- datos de la cuenta ---------------- */
  const ini = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(x => x[0]).join("").toUpperCase();
  function pintarCuenta() {
    if (typeof YO === "undefined" || !YO) return;
    const maestra = YO.id === "maestra";
    $("#pnMe").innerHTML = `<span class="cu-av sm" aria-hidden="true">${h(maestra ? "★" : ini(YO.nombre))}</span><span class="pn-me-t"><b>${h(maestra ? "Acceso maestro" : YO.nombre)}</b><small>${maestra ? "recuperación" : "@" + h(YO.usuario)}</small></span>`;
    $("#cuAv").textContent = maestra ? "★" : ini(YO.nombre);
    const f = $("#cuPerfilF");
    if (!f.contains(document.activeElement)) { f.nombre.value = maestra ? "" : YO.nombre; f.usuario.value = maestra ? "" : YO.usuario; }
    $("#cuPerfil").classList.toggle("hidden", maestra);
    $("#cuClave").classList.toggle("hidden", maestra);
    const al = $("#cuAlert"), sinPerfiles = maestra && !USERS.length;
    al.classList.toggle("hidden", !maestra);
    al.innerHTML = sinPerfiles
      ? "<b>Crea tu perfil para empezar.</b> Ponle tu nombre, un usuario y una contraseña nueva. Después agrega a tu socio con su propio usuario."
      : "<b>Entraste con la contraseña maestra.</b> Úsala solo para recuperar perfiles: aquí puedes poner una contraseña nueva a quien la olvidó.";
    $("#cuAdd summary").textContent = sinPerfiles ? "Crear mi perfil" : "+ Agregar administrador";
    if (sinPerfiles) $("#cuAdd").open = true;
    $("#cuList").innerHTML = USERS.length ? USERS.map(u => `
      <li data-id="${h(u.id)}">
        <span class="cu-av sm" aria-hidden="true">${h(ini(u.nombre))}</span>
        <span class="cu-li-t"><b>${h(u.nombre)}${u.id === YO.id ? " <em>tú</em>" : ""}</b><small>@${h(u.usuario)}</small></span>
        ${u.id === YO.id ? "" : `<span class="cu-li-a"><button class="btn btn-sm" type="button" data-clave>Nueva contraseña</button><button class="btn btn-sm btn-danger" type="button" data-quitar>Quitar</button></span>`}
      </li>`).join("") : `<li class="cu-empty">Todavía no hay perfiles.</li>`;
    if (sinPerfiles && actual !== "cuenta") ir("cuenta"); else ir(actual || inicial(), false);
  }
  document.addEventListener("cm:yo", pintarCuenta);

  const ocupado = async (form, fn) => {
    const b = form.querySelector("[type=submit]"); b.disabled = true;
    try { await fn(); } catch (ex) { if (ex && ex.message && !/Sesión/.test(ex.message)) toast(ex.message, true); }
    finally { b.disabled = false; }
  };
  $("#cuPerfilF").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target;
    ocupado(f, async () => { await cuentas("perfil", { nombre: f.nombre.value, usuario: f.usuario.value }); toast("Perfil guardado"); });
  });
  $("#cuClaveF").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target;
    if (f.nueva.value.length < 6) { toast("La contraseña nueva debe tener al menos 6 caracteres.", true); return; }
    if (f.nueva.value !== f.otra.value) { toast("Las dos contraseñas nuevas no coinciden.", true); f.otra.focus(); return; }
    ocupado(f, async () => { await cuentas("clave", { actual: f.actual.value, nueva: f.nueva.value }); f.reset(); toast("Contraseña cambiada · tus otros dispositivos tendrán que entrar de nuevo"); });
  });
  $("#cuAddF").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target;
    ocupado(f, async () => {
      const primero = YO && YO.id === "maestra" && !USERS.length;
      await cuentas("crear", { nombre: f.nombre.value, usuario: f.usuario.value, clave: f.clave.value });
      f.reset(); $("#cuAdd").open = false;
      toast(primero ? "Listo, ya entras con tu usuario. Ahora agrega a tu socio." : "Administrador creado");
    });
  });
  $("#cuList").addEventListener("click", async e => {
    const li = e.target.closest("[data-id]"); if (!li) return;
    const u = USERS.find(x => x.id === li.dataset.id); if (!u) return;
    try {
      if (e.target.closest("[data-clave]")) {
        const nueva = prompt(`Contraseña nueva para ${u.nombre} (mínimo 6 caracteres).\nSe le cerrará la sesión y entrará con esta.`);
        if (nueva === null) return;
        if (nueva.length < 6) { toast("Debe tener al menos 6 caracteres.", true); return; }
        await cuentas("claveDe", { id: u.id, nueva }); toast(`Contraseña de ${u.nombre} cambiada`);
      } else if (e.target.closest("[data-quitar]")) {
        if (!confirm(`¿Quitar a ${u.nombre} (@${u.usuario})? Ya no podrá entrar al panel.`)) return;
        await cuentas("borrar", { id: u.id }); toast(`${u.nombre} ya no es administrador`);
      }
    } catch (ex) { if (!/Sesión/.test(ex.message)) toast(ex.message, true); }
  });
  $("#cuTodo").addEventListener("click", async () => {
    if (!confirm("¿Cerrar tu sesión en todos tus dispositivos, incluido este?")) return;
    try { await cuentas("salirTodo"); } catch (_) {}
    showLock("Cerraste sesión en todos tus dispositivos.");
  });

  const inicial = () => { const x = location.hash.slice(1); if (vistaDe[x]) return x; try { return localStorage.getItem("cmVista") || "inv"; } catch (_) { return "inv"; } };
  ir(inicial(), false);
  pintaBadge();
  if (typeof YO !== "undefined" && YO) pintarCuenta();

  /* ---------------- entrada: la luz ámbar sigue al cursor (solo con mouse) ---------------- */
  const lockEl = $("#lock");
  if (lockEl && matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce.matches) {
    let tx = 30, ty = 40, x = 30, y = 40, raf = 0;
    const paso = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      lockEl.style.setProperty("--lx", x.toFixed(2) + "%"); lockEl.style.setProperty("--ly", y.toFixed(2) + "%");
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(paso) : 0;
    };
    lockEl.addEventListener("pointermove", e => { tx = (e.clientX / innerWidth) * 100; ty = (e.clientY / innerHeight) * 100; if (!raf) raf = requestAnimationFrame(paso); });
  }
})();
