/* Estado de Spawnea: retoques de la página de estado.
   - Quita el emoji del resumen («✅ Todo funciona…») y titula la pestaña.
   - Dibuja en cada tarjeta la disponibilidad de los últimos 30 días (una barra
     por día) con los minutos caídos que guarda history/summary.json. */
(function () {
  var INICIO = "2026-12-14"; // primer día con comprobaciones
  var DIAS = 30;
  var FUENTE = "https://raw.githubusercontent.com/pfgluigi/status/master/history/summary.json";
  var emoji = /^[\s☀-➿⬀-⯿️‍]*(?:[\uD83C-\uD83E][\uDC00-\uDFFF][\s️‍]*)*/;
  var resumen = null;

  function fecha(d) { return d.toISOString().slice(0, 10); }
  function bonita(iso) {
    var p = iso.split("-");
    var m = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][+p[1] - 1];
    return +p[2] + " " + m;
  }

  function barras(sitio) {
    var caidos = (sitio && sitio.dailyMinutesDown) || {};
    var hoy = new Date();
    var html = "";
    for (var i = DIAS - 1; i >= 0; i--) {
      var d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() - i));
      var iso = fecha(d);
      var clase, texto;
      if (iso < INICIO) {
        clase = "nd"; texto = "sin datos";
      } else {
        var min = +caidos[iso] || 0;
        var pct = Math.max(0, 100 - (min / 1440) * 100);
        clase = min === 0 ? "ok" : min <= 30 ? "med" : "mal";
        texto = min === 0 ? "sin caídas" : "caído " + min + " min (" + pct.toFixed(2).replace(".", ",") + " %)";
      }
      html += '<i class="' + clase + '" title="' + bonita(iso) + ": " + texto + '"></i>';
    }
    return html;
  }

  function pintar() {
    if (!resumen) return;
    document.querySelectorAll("section.live-status article").forEach(function (a) {
      if (a.querySelector(".sp-dias")) return;
      var nombre = (a.querySelector("h4 a") || {}).textContent;
      if (!nombre) return;
      var sitio = resumen.filter(function (s) { return s.name === nombre.trim(); })[0];
      if (!sitio) return;
      var caja = document.createElement("div");
      caja.className = "sp-dias";
      caja.innerHTML = '<div class="sp-barras" role="img" aria-label="Disponibilidad de los últimos 30 días">' + barras(sitio) +
        '</div><div class="sp-leyenda"><span>Hace 30 días</span><span>Hoy</span></div>';
      a.appendChild(caja);
    });
  }

  // ---- La escena de la mascota en la cabecera (motor de las guías de la tienda) ----
  var ORDEN = ["Tienda", "Panel de control", "Servidores de juego eu1", "Servidores de juego eu2"];
  var jugador = null, lienzo = null, escena = null, firma = "", ZOOM = 1.0;
  function estados() {
    if (!resumen) return ["up", "up", "up", "up"];
    return ORDEN.map(function (n) {
      var s = resumen.filter(function (x) { return x.name === n; })[0];
      return s && s.status ? s.status : "up";
    });
  }
  function escenaEnCabecera() {
    if (!window.SpawnEstado || !window.Vox) return;
    var cab = document.querySelector("main > header");
    if (!cab) return;
    var est = estados(), f = est.join(",");
    if (!cab.querySelector(".sp-escena")) {
      var caja = document.createElement("div");
      caja.className = "sp-escena";
      caja.setAttribute("aria-hidden", "true");
      lienzo = document.createElement("canvas");
      caja.appendChild(lienzo);
      cab.appendChild(caja);
      cab.classList.add("sp-con-escena");
      escena = SpawnEstado.build(est); escena.zoom = ZOOM; firma = f;
      var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (jugador) jugador.stop();
      jugador = Vox.player([{ cv: lienzo, S: escena }], quieto);
    } else if (f !== firma && jugador) {
      escena = SpawnEstado.build(est); escena.zoom = ZOOM; firma = f;
      jugador.swap(lienzo, escena);
    }
  }

  function limpiar() {
    if (document.title === "Spawnea") document.title = "Estado de Spawnea";
    document.querySelectorAll("main > article").forEach(function (a) {
      a.childNodes.forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim() && emoji.test(n.textContent)) {
          var t = n.textContent.replace(emoji, "");
          if (t !== n.textContent) n.textContent = t;
        }
      });
    });
    pintar();
    escenaEnCabecera();
  }

  fetch(FUENTE, { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { if (Array.isArray(j)) { resumen = j; pintar(); escenaEnCabecera(); } })
    .catch(function () {});

  new MutationObserver(limpiar).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener("DOMContentLoaded", limpiar);
})();
