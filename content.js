// Roda no mundo da página (world: MAIN) para usar a API do Webix da grade do MK.
(() => {
  if (window.__mkAtalhos) return;
  window.__mkAtalhos = true;

  const norm = (s) =>
    String(s == null ? "" : s)
      .replace(/<[^>]*>/g, "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, " ").trim().toLowerCase();

  // Configurações vindas do popup (via bridge.js)
  const COR_PADRAO = "#63d391"; // verde MK
  let settings = {
    usuario: "", cor: COR_PADRAO,
    ocultarDiagnostico: true, ocultarCarregarTudo: false,
    ocultarTroca: true, ocultarSupervisao: true,
    ocultarBarra: false, ocultarSub: false, barraReduzida: false, resetPos: 0, autoRefresh: true,
  };
  function salvarConfig(set) {
    Object.assign(settings, set);
    window.postMessage({ mkaPage: "set", set }, "*");
  }
  // Cor do texto sobre a cor de destaque (escuro em cores claras, branco em escuras)
  function contraste(hex) {
    const n = parseInt(hex.slice(1), 16);
    const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? "#1c2f35" : "#ffffff";
  }
  function aplicarConfig() {
    if (!bar) return;
    bar.classList.toggle("mka-off", !!settings.ocultarBarra);
    bar.classList.toggle("mka-compact", !!settings.barraReduzida); // só ícones
    bar.classList.toggle("mka-square", settings.formaMin === "quadrado");
    bar.classList.toggle("mka-min", minimizada());
    // subfiltros ocultos: some a linha e desfaz o que estiver marcado
    const sub = bar.querySelector(".mka-rowsub");
    if (sub) sub.classList.toggle("mka-off", !!settings.ocultarSub);
    if (settings.ocultarSub && subOn.size) {
      subOn.clear();
      bar.querySelectorAll("button[data-s]").forEach((b) => b.classList.remove("mka-on"));
      apply();
    }
    const cor = /^#[0-9a-f]{6}$/i.test(settings.cor) ? settings.cor : COR_PADRAO;
    bar.style.setProperty("--mka-accent", cor);
    bar.style.setProperty("--mka-accent-fg", contraste(cor));
    // cada botão com data-k some se settings["ocultar" + Chave] estiver ligado
    bar.querySelectorAll("[data-k]").forEach((b) => {
      const k = b.dataset.k;
      b.classList.toggle("mka-off", !!settings["ocultar" + k[0].toUpperCase() + k.slice(1)]);
    });
    let last = null;
    try { last = localStorage.getItem("mka-reset"); } catch (e) {}
    if (String(settings.resetPos) !== last) {
      try { localStorage.removeItem("mka-pos"); localStorage.setItem("mka-reset", String(settings.resetPos)); } catch (e) {}
      if (last !== null) { bar.style.left = bar.style.top = ""; bar.style.right = ""; bar.style.bottom = ""; }
    }
  }
  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (ev.source !== window || !d || !d.mkaBridge) return;
    Object.assign(settings, d.settings);
    aplicarConfig();
  });
  window.postMessage({ mkaPage: "get" }, "*");

  let active = null;
  let bar = null;
  let rowTop = null; // linha dos botões
  let info = null;
  let fab = null; // bolha/quadrado da barra minimizada
  let ctx = null; // { grid, pid, sid }

  function setInfo(t) { if (info) info.textContent = t; }

  const OS_COLS = ["os", "statusos", "situacaoos", "osstatus", "ordemdeservico", "ordemservico", "ordensdeservico"];

  // Submarcadores: filtros extras que se somam (E) ao atalho ativo.
  // Dentro de O.S vale "ou" entre as opções marcadas.
  const SUBS = {
    resgate: [{ k: "semresgate", l: "Sem resgate", i: "userx", re: /^semresgate$/ }],
    os: [
      { k: "inexistente", l: "Inexistente", i: "ban", re: /^inexistente/ },
      { k: "concluido", l: "Concluído", i: "check", re: /^conclui/ },
      { k: "agendada", l: "Agendada", i: "calendar", re: /^agendad/ },
      { k: "semagendamento", l: "Sem agendamento", i: "calendarx", re: /^semagendamento/ },
    ],
  };
  // Valor de uma célula como aparece na tela (a coluna pode ter template/formato);
  // se não der para obter, usa o dado bruto.
  function cell(o, col) {
    let v = o[col];
    try {
      const t = ctx.grid.getText(o.id, col);
      if (t != null && String(t).replace(/<[^>]*>/g, "").trim() !== "") v = t;
    } catch (e) {}
    return v;
  }
  // Nomes: palavras sem acento, maiúsculas ou pontuação ("douglas.ferreira" = "DOUGLAS FERREIRA")
  const palavras = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
  // O nome digitado bate se todas as palavras dele aparecem na célula, em qualquer ordem
  // ("Eduardo Caetano" acha "EDUARDO CAETANO DA SILVA")
  function nomeBate(valor, alvo) {
    if (!alvo.length) return false;
    const p = palavras(valor);
    return alvo.every((w) => p.includes(w));
  }

  const subOn = new Set(); // chaves marcadas
  const subAtivo = () => subOn.size > 0;
  function subTest(o) {
    const g = (grupo, id) => {
      const marcados = SUBS[grupo].filter((x) => subOn.has(x.k));
      if (!marcados.length) return true;
      if (id == null) return false;
      const v = norm(cell(o, id)).replace(/[^a-z0-9]/g, "");
      return marcados.some((x) => x.re.test(v));
    };
    return g("resgate", ctx.rid) && g("os", ctx.oid);
  }

  function headerText(col) {
    let h = col.header;
    if (Array.isArray(h)) h = h[0];
    if (h && typeof h === "object") h = h.text;
    return norm(h);
  }

  // Procura a grade Webix que tem as colunas Processo e Subprocesso
  function locate() {
    if (!window.webix) return null;
    const nodes = document.querySelectorAll(".webix_dtable");
    for (const n of nodes) {
      let grid;
      try { grid = window.webix.$$(n); } catch (e) { continue; }
      if (!grid || !grid.config || !grid.config.columns) continue;
      const cols = grid.config.columns;
      const p = cols.find((c) => headerText(c) === "processo");
      const s = cols.find((c) => headerText(c) === "subprocesso");
      const r = cols.find((c) => headerText(c) === "resgate");
      // coluna da O.S: "O.S", "OS", "Status O.S", "Ordem de serviço"…
      const o = cols.find((c) => OS_COLS.includes(headerText(c).replace(/[^a-z0-9]/g, "")));
      if (p && s) return { grid, pid: p.id, sid: s.id, rid: r ? r.id : null, oid: o ? o.id : null };
    }
    return null;
  }

  // Chave de comparação: só letras e números, sem acento nem maiúsculas.
  // Assim "Suporte/App Sac", "SUPORTE APP/SAC" e "Suporte App Sac" são o mesmo processo.
  const key = (s) => norm(s).replace(/[^a-z0-9]/g, "");

  function matches(preset, proc, sub) {
    const p = key(proc), s = key(sub);
    return preset.regras.some(
      (r) =>
        (!r.processo || key(r.processo) === p) && // sem "processo" = qualquer processo
        (!r.subprocessos || r.subprocessos.some((x) => key(x) === s))
    );
  }

  function total() { return Object.keys(ctx.grid.data.pull || {}).length; }

  function apply() {
    if (!ctx) return;
    const { grid } = ctx;
    if (active || subAtivo()) {
      grid.filter((o) => (!active || active.test(o)) && (!subAtivo() || subTest(o)));
      setInfo(`${grid.count()} de ${total()}` + (total() ? (ultima ? " · " + hora() : "") : " — carregue os dados"));
    } else {
      grid.filter();
      setInfo(ultima && total() ? "atualizado " + hora() : "");
    }
  }

  // Liga/desliga um filtro. `test` recebe a linha (objeto de dados da grade).
  function toggle(nome, test) {
    if (!ctx) { setInfo("grade não encontrada"); return; }
    if (!carregado) { setInfo("clique em Carregar tudo primeiro"); return; }
    active = active && active.nome === nome ? null : { nome, test };
    bar.querySelectorAll("button[data-p]").forEach((b) =>
      b.classList.toggle("mka-on", !!active && b.dataset.p === active.nome)
    );
    apply();
  }

  function toggleSub(k, grupo) {
    if (!ctx) { setInfo("grade não encontrada"); return; }
    if (!carregado) { setInfo("clique em Carregar tudo primeiro"); return; }
    if (grupo === "resgate" && !ctx.rid) { setInfo("coluna Resgate não encontrada"); return; }
    if (grupo === "os" && !ctx.oid) { setInfo("coluna O.S não encontrada (veja o Diagnóstico)"); return; }
    if (subOn.has(k)) subOn.delete(k); else subOn.add(k);
    bar.querySelectorAll("button[data-s]").forEach((b) => b.classList.toggle("mka-on", subOn.has(b.dataset.s)));
    apply();
  }

  function select(preset) {
    toggle(preset.nome, (o) => matches(preset, norm(o[ctx.pid]), norm(o[ctx.sid])));
  }

  // Nome do operador, como aparece na coluna Resgate (guardado neste navegador)
  // Guardado em chrome.storage (editável no popup da extensão)
  const KEY = "mka-usuario"; // valor antigo, migrado uma vez
  function getUser(trocar) {
    let u = settings.usuario || "";
    if (!u) {
      try { u = localStorage.getItem(KEY) || ""; } catch (e) {}
      if (u) salvarConfig({ usuario: u });
    }
    if (!u || trocar) {
      const r = window.prompt("Seu nome como aparece na coluna Resgate. Pode ser completo ou só nome e sobrenome (também dá para mudar no ícone da extensão):", u);
      if (r == null || !r.trim()) return u || null;
      u = r.trim();
      salvarConfig({ usuario: u });
    }
    return u;
  }

  function meus(ev) {
    if (!ctx) { setInfo("grade não encontrada"); return; }
    if (!carregado) { setInfo("clique em Carregar tudo primeiro"); return; }
    if (!ctx.rid) { setInfo("coluna Resgate não encontrada"); return; }
    const trocar = !!(ev && ev.shiftKey);
    const u = getUser(trocar);
    if (!u) { setInfo("informe seu usuário"); return; }
    if (trocar && active && active.nome === "Meus atendimentos") active = null; // reaplica com o novo nome
    const alvo = palavras(u);
    toggle("Meus atendimentos", (o) => nomeBate(cell(o, ctx.rid), alvo));
    if (active) setInfo(`${ctx.grid.count()} de ${total()} — ${u}`);
  }

  function copiar(txt) {
    try {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      setInfo(ok ? "diagnóstico copiado" : "veja o console (F12)");
    } catch (e) { setInfo("veja o console (F12)"); }
  }

  function diagnostico() {
    if (!ctx) { setInfo("grade não encontrada"); return; }
    const { grid, pid, sid } = ctx;
    const out = {
      colunas: grid.config.columns.map((c) => ({ id: c.id, header: headerText(c) })),
      processoId: pid, subprocessoId: sid,
      total: total(), visiveis: grid.count(),
    };
    const pares = {};
    Object.values(grid.data.pull || {}).forEach((o) => {
      const k = JSON.stringify([o[pid], o[sid]]);
      pares[k] = (pares[k] || 0) + 1;
    });
    out.processoSubprocesso = Object.entries(pares)
      .sort((a, b) => b[1] - a[1]).slice(0, 40)
      .map(([k, n]) => ({ par: JSON.parse(k), n }));
    // valores da O.S e quantos "sem resgate" (sem listar nomes de operadores)
    out.osColunaId = ctx.oid;
    if (ctx.oid != null) {
      const v = {};
      Object.values(grid.data.pull || {}).forEach((o) => { const s = String(o[ctx.oid]); v[s] = (v[s] || 0) + 1; });
      out.osValores = v;
    }
    if (ctx.rid != null) {
      const linhas = Object.values(grid.data.pull || {});
      out.semResgate = linhas.filter((o) => /^semresgate$/.test(norm(cell(o, ctx.rid)).replace(/[^a-z0-9]/g, ""))).length;
      out.resgateVazio = linhas.filter((o) => !String(cell(o, ctx.rid) == null ? "" : cell(o, ctx.rid)).trim()).length;
      // como o Resgate aparece (texto na tela x dado bruto) e os nomes mais frequentes (colaboradores)
      const nomes = {};
      linhas.forEach((o) => { const s = String(cell(o, ctx.rid)); nomes[s] = (nomes[s] || 0) + 1; });
      out.resgateNomes = Object.entries(nomes).sort((a, b) => b[1] - a[1]).slice(0, 30);
      const ex = linhas.find((o) => String(o[ctx.rid] == null ? "" : o[ctx.rid]).trim());
      if (ex) out.resgateExemploBrutoXTela = [ex[ctx.rid], cell(ex, ctx.rid)];
    }
    const txt = JSON.stringify(out, null, 1);
    console.log("[MK Atalhos]", txt);
    copiar(txt);
  }

  function carregarTudo() {
    carregado = true;
    ultima = Date.now();
    atualizarTrava();
    const el = Array.from(document.querySelectorAll("[title], [alt], [data-original-title], [data-title], [webix_tooltip]")).find((e) =>
      /todos os dados|filtrar no servidor/i.test(
        [e.title, e.alt, e.getAttribute("data-original-title"), e.getAttribute("data-title"), e.getAttribute("webix_tooltip")].join(" ")
      )
    );
    if (el) { el.click(); setInfo("carregando…"); setTimeout(apply, 2000); }
    else setInfo("clique no ícone vermelho do rodapé");
  }

  // Atualização dos dados sem recarregar a página: recarrega só a grade (API do Webix);
  // os filtros e submarcadores ativos são reaplicados quando os dados chegam.
  let ultima = 0;       // quando os dados foram carregados/atualizados pela última vez
  let atualizando = false;
  const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  function atualizar(manual) {
    if (!ctx || atualizando) return;
    if (!carregado) { if (manual) setInfo("clique em Carregar tudo primeiro"); return; }
    const g = ctx.grid;
    const url = g.data && g.data.url || g.config.url;
    let feito = false;
    if (url) {
      try { g.load(url); feito = true; } catch (e) { console.error("[MK Atalhos]", e); }
    }
    if (!feito) {
      // sem URL na grade: tenta o botão nativo de atualizar, se existir
      const el = Array.from(document.querySelectorAll("[title], [alt], [data-original-title], [webix_tooltip]")).find((e) =>
        /atualizar|recarregar|refresh/i.test([e.title, e.alt, e.getAttribute("data-original-title"), e.getAttribute("webix_tooltip")].join(" "))
      );
      if (el) { el.click(); feito = true; }
    }
    if (!feito) { if (manual) setInfo("não achei como atualizar a grade"); return; }
    atualizando = true;
    ultima = Date.now();
    setInfo("atualizando…");
    setTimeout(() => { atualizando = false; apply(); }, 2500);
  }

  // A cada 3 minutos, com a aba visível e depois do primeiro Carregar tudo
  const INTERVALO = 3 * 60 * 1000;
  function autoAtualizar() {
    if (!settings.autoRefresh || !carregado || !ctx || atualizando) return;
    try { if (D.hidden) return; } catch (e) {}
    if (Date.now() - ultima >= INTERVALO) atualizar(false);
  }

  function safe(nome, fn) {
    return (ev) => {
      setInfo("clique: " + nome + "…");
      try { fn(ev); } catch (e) {
        console.error("[MK Atalhos]", e);
        setInfo("erro: " + e.message);
      }
    };
  }

  // Ícones (estilo traço, 24x24)
  const ICONS = {
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    swap: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    phoneoff: '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    userx: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="22" y2="13"/><line x1="22" y1="8" x2="17" y2="13"/>',
    ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    calendarx: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="10" y1="14" x2="14" y2="18"/><line x1="14" y1="14" x2="10" y2="18"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    minimize: '<line x1="5" y1="12" x2="19" y2="12"/>',
  };
  // A barra vive no documento do topo do MK (quando acessível), para poder ser
  // arrastada para fora do iframe da grade, ex.: ao lado das moedas.
  let D = document;
  let forcaLocal = false; // true: a barra no topo não ficou visível; usa o iframe
  function hostDoc() {
    if (forcaLocal) return document;
    try {
      const d = window.top.document;
      // frameset não renderiza elementos soltos
      if (d && d.body && d.body.tagName === "BODY") return d;
    } catch (e) {}
    return document;
  }

  // Confere se a barra realmente está visível e clicável; se não, volta para o iframe
  function verificar() {
    if (!bar || D === document) return;
    if (bar.classList.contains("mka-off") || bar.classList.contains("mka-away")) return;
    let ok = false;
    try {
      const r = bar.getBoundingClientRect();
      const win = D.defaultView;
      const dentro = r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 &&
                     r.left < win.innerWidth && r.top < win.innerHeight;
      const topo = dentro && D.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      ok = !!topo && bar.contains(topo);
    } catch (e) {}
    if (!ok) {
      console.warn("[MK Atalhos] barra invisível no topo; usando o iframe da grade");
      forcaLocal = true;
      bar.remove(); bar = null; info = null; // o ciclo seguinte recria no iframe
    }
  }
  // A barra só aparece enquanto a tela de atendimentos (este iframe) está visível
  function visivelNoTopo() {
    try {
      let w = window;
      while (w !== w.top) {
        const fe = w.frameElement;
        if (!fe || !fe.getClientRects().length) return false;
        w = w.parent;
      }
    } catch (e) {}
    return true;
  }

  function icone(nome) {
    const s = D.createElement("span");
    s.className = "mka-ico";
    s.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[nome] || ICONS.filter}</svg>`;
    return s;
  }

  // Botões de filtro ficam travados até o 1º clique em "Carregar tudo"
  let carregado = false;
  function atualizarTrava() {
    if (!bar) return;
    bar.querySelectorAll("button[data-p], button[data-s]").forEach((b) => {
      b.disabled = !carregado;
      b.classList.toggle("mka-lock", !carregado);
      b.title = carregado ? b.dataset.tip : b.dataset.tip + " (clique em “Carregar tudo” primeiro)";
    });
  }

  function mkBtn(label, title, fn, preset, key, ico) {
    const b = D.createElement("button");
    b.appendChild(icone(ico));
    const t = D.createElement("span");
    t.className = "mka-txt";
    t.textContent = label;
    b.appendChild(t);
    b.title = title;
    b.dataset.tip = title;
    if (preset) b.dataset.p = preset.nome;
    if (key) b.dataset.k = key;
    b.addEventListener("click", safe(label, fn), true);
    (rowTop || bar).appendChild(b);
  }

  // Move a barra livremente pela tela; a posição fica salva neste navegador
  const POS = "mka-pos";
  function clampPos(el, x, y) {
    const w = el.offsetWidth, h = el.offsetHeight;
    const win = el.ownerDocument.defaultView || window;
    return [
      Math.min(Math.max(0, x), Math.max(0, win.innerWidth - w)),
      Math.min(Math.max(0, y), Math.max(0, win.innerHeight - h)),
    ];
  }
  function place(el, x, y) {
    const [cx, cy] = clampPos(el, x, y);
    el.style.left = cx + "px";
    el.style.top = cy + "px";
    el.style.right = "auto";
    el.style.bottom = "auto";
  }
  // Minimizada: a barra vira uma bolha/quadrado; o estado fica salvo neste navegador
  const MIN = "mka-min";
  function minimizada() {
    try { return localStorage.getItem(MIN) === "1"; } catch (e) { return false; }
  }
  function minimizar(on) {
    try { localStorage.setItem(MIN, on ? "1" : "0"); } catch (e) {}
    if (!bar) return;
    bar.classList.toggle("mka-min", on);
    // ao expandir, garante que a barra continue inteira dentro da janela
    if (bar.style.left) requestAnimationFrame(() => place(bar, parseFloat(bar.style.left), parseFloat(bar.style.top)));
  }
  function makeDraggable(el, handle, onTap) {
    try {
      const s = JSON.parse(localStorage.getItem(POS) || "null");
      if (s) requestAnimationFrame(() => place(el, s.x, s.y));
    } catch (e) {}
    handle.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      const dx = ev.clientX - r.left, dy = ev.clientY - r.top;
      handle.setPointerCapture(ev.pointerId);
      const x0 = ev.clientX, y0 = ev.clientY;
      let moveu = false;
      const move = (e) => {
        if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 4) moveu = true;
        place(el, e.clientX - dx, e.clientY - dy);
      };
      const up = () => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", up);
        if (!moveu && onTap) { onTap(); return; } // clique sem arrastar
        try {
          const b = el.getBoundingClientRect();
          localStorage.setItem(POS, JSON.stringify({ x: b.left, y: b.top }));
        } catch (e) {}
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", up);
    });
    (el.ownerDocument.defaultView || window).addEventListener("resize", () => {
      if (el.style.left) place(el, parseFloat(el.style.left), parseFloat(el.style.top));
    });
  }

  function build() {
    D = hostDoc();
    // injeta o CSS direto no documento que vai hospedar a barra
    if (!D.getElementById("mka-style")) {
      const st = D.createElement("style");
      st.id = "mka-style";
      st.textContent = window.MK_CSS || "";
      (D.head || D.documentElement).appendChild(st);
    }
    bar = D.createElement("div");
    bar.className = "mka-bar";
    const grip = D.createElement("span");
    grip.className = "mka-grip";
    grip.textContent = "⠿";
    grip.title = "Arraste para mover";
    // duas linhas empilhadas: botões (em cima) e submarcadores (embaixo); a barra tem a largura da maior
    rowTop = D.createElement("div");
    rowTop.className = "mka-row";
    bar.appendChild(rowTop);
    rowTop.appendChild(grip);
    makeDraggable(bar, grip);
    // botão de minimizar (fica logo após a alça)
    const minB = D.createElement("button");
    minB.className = "mka-minbtn";
    minB.title = "Minimizar a barra";
    minB.appendChild(icone("minimize"));
    minB.addEventListener("click", safe("Minimizar", () => minimizar(true)), true);
    rowTop.appendChild(minB);
    // bolha/quadrado: aparece só minimizada; clique abre, arrastar move
    fab = D.createElement("span");
    fab.className = "mka-fab";
    fab.title = "MK Atalhos: clique para abrir, arraste para mover";
    fab.appendChild(icone("filter"));
    bar.appendChild(fab);
    makeDraggable(bar, fab, () => minimizar(false));
    (window.MK_PRESETS || []).forEach((p) => mkBtn(p.nome, "Filtrar: " + p.nome, () => select(p), p, p.chave, p.icone));
    mkBtn("Meus atendimentos", "Filtra a coluna Resgate pelo seu usuário (Shift+clique troca o nome)", meus, { nome: "Meus atendimentos" }, null, "user");
    mkBtn("Carregar tudo", "Equivale a 'Todos os dados / Filtrar no servidor'", carregarTudo, null, "carregarTudo", "download");
    mkBtn("Atualizar", "Recarrega os dados da grade agora, sem recarregar a página (automático a cada 3 minutos)", () => atualizar(true), null, "atualizar", "refresh");
    mkBtn("Diagnóstico", "Copia colunas e combinações Processo/Subprocesso (sem dados de clientes)", diagnostico, null, "diagnostico", "activity");
    info = D.createElement("span");
    info.className = "mka-info";
    rowTop.appendChild(info);
    // segunda linha: submarcadores que se somam ao atalho ativo
    const rowSub = D.createElement("div");
    rowSub.className = "mka-row mka-rowsub";
    bar.appendChild(rowSub);
    const grupo = (rotulo, g) => {
      const l = D.createElement("span");
      l.className = "mka-lbl";
      l.textContent = rotulo;
      rowSub.appendChild(l);
      SUBS[g].forEach((x) => {
        const c = D.createElement("button");
        c.className = "mka-chip";
        c.appendChild(icone(x.i));
        const ct = D.createElement("span");
        ct.className = "mka-txt";
        ct.textContent = x.l;
        c.appendChild(ct);
        c.dataset.s = x.k;
        c.dataset.tip = "Filtrar " + rotulo + ": " + x.l;
        c.title = c.dataset.tip;
        c.addEventListener("click", safe(x.l, () => toggleSub(x.k, g)), true);
        rowSub.appendChild(c);
      });
    };
    grupo("Resgate", "resgate");
    grupo("O.S", "os");
    D.body.appendChild(bar);
    aplicarConfig();
    atualizarTrava();
    window.postMessage({ mkaPage: "get" }, "*");
    setTimeout(verificar, 1500);
  }

  // Reaplica o filtro quando a grade recarrega dados do servidor
  function hook(grid) {
    try {
      grid.attachEvent("onAfterLoad", () => setTimeout(() => { if (active || subAtivo()) apply(); }, 50));
    } catch (e) {}
  }

  let misses = 0;
  setInterval(() => {
    const c = locate();
    if (c) {
      misses = 0;
      if (!ctx || ctx.grid !== c.grid) { ctx = c; hook(c.grid); }
      if (!bar) build();
    } else if (++misses >= 3 && bar) {
      bar.remove(); bar = null; info = null; fab = null; ctx = null;
    }
    if (bar) bar.classList.toggle("mka-away", !visivelNoTopo());
    if (fab) fab.classList.toggle("mka-act", !!(active || subAtivo())); // marca quando há filtro ligado
    autoAtualizar();
  }, 1000);

  // Ao fechar/trocar a tela de atendimentos, a barra (que está no topo) some junto
  const sumir = () => { if (bar) { bar.remove(); bar = null; info = null; fab = null; } };
  window.addEventListener("pagehide", sumir);
  window.addEventListener("beforeunload", sumir);
})();
