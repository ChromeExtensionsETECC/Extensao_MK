// Mundo isolado: ponte entre chrome.storage (configurações) e o script da página (world MAIN).
(() => {
  const DEFAULTS = {
    usuario: "",
    cor: "#63d391",
    ocultarDiagnostico: true,
    ocultarCarregarTudo: false,
    ocultarTroca: true,
    ocultarSupervisao: true,
    ocultarBarra: false,
    ocultarSub: false,
    barraReduzida: false,
    resetPos: 0,
    autoRefresh: true,
    formaMin: "bolha",
  };

  function push() {
    try {
      chrome.storage.local.get(DEFAULTS, (s) =>
        window.postMessage({ mkaBridge: true, settings: s }, "*")
      );
    } catch (e) { /* extensão recarregada: ignora até F5 */ }
  }

  try { chrome.storage.onChanged.addListener(push); } catch (e) {}

  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (ev.source !== window || !d || !d.mkaPage) return;
    if (d.mkaPage === "get") push();
    if (d.set && typeof d.set === "object") {
      const ok = {};
      for (const k of Object.keys(DEFAULTS)) if (k in d.set) ok[k] = d.set[k];
      try { chrome.storage.local.set(ok); } catch (e) {}
    }
  });

  push();
})();
