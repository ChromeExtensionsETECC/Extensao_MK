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
const SWITCHES = ["autoRefresh", "barraReduzida", "ocultarSub","ocultarTroca", "ocultarSupervisao", "ocultarDiagnostico", "ocultarCarregarTudo", "ocultarBarra"];

const $ = (id) => document.getElementById(id);
const status = $("status");
const PADRAO = "As alterações são salvas automaticamente.";
let t;

function aviso(txt) {
  status.textContent = txt;
  clearTimeout(t);
  t = setTimeout(() => (status.textContent = PADRAO), 1500);
}
const salvo = () => aviso("Salvo ✓");

// Aceita "#abc", "abc", "#aabbcc" ou "aabbcc"; devolve "#aabbcc" ou null
function normalizaHex(v) {
  let h = String(v).trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) h = h.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(h) ? "#" + h : null;
}

function mostraCor(cor) {
  $("hex").value = cor;
  $("picker").value = cor;
  document.querySelectorAll(".sw").forEach((b) => {
    const on = b.dataset.cor === cor;
    b.classList.toggle("on", on);
    b.setAttribute("aria-checked", String(on));
  });
}

function salvaCor(cor) {
  mostraCor(cor);
  $("hexMsg").textContent = "Ex.: #ff8800";
  chrome.storage.local.set({ cor }, salvo);
}

chrome.storage.local.get(DEFAULTS, (s) => {
  $("usuario").value = s.usuario;
  SWITCHES.forEach((k) => { $(k).checked = !!s[k]; });
  mostraCor(normalizaHex(s.cor) || DEFAULTS.cor);
  mostraForma(s.formaMin);
});

function mostraForma(f) {
  document.querySelectorAll(".forma").forEach((b) => {
    const on = b.dataset.forma === f;
    b.classList.toggle("on", on);
    b.setAttribute("aria-checked", String(on));
  });
}
document.querySelectorAll(".forma").forEach((b) =>
  b.addEventListener("click", () => {
    mostraForma(b.dataset.forma);
    chrome.storage.local.set({ formaMin: b.dataset.forma }, salvo);
  })
);

let deb;
$("usuario").addEventListener("input", (e) => {
  clearTimeout(deb);
  deb = setTimeout(() => chrome.storage.local.set({ usuario: e.target.value.trim() }, salvo), 300);
});

SWITCHES.forEach((k) => {
  $(k).addEventListener("change", (e) => chrome.storage.local.set({ [k]: e.target.checked }, salvo));
});

document.querySelectorAll(".sw").forEach((b) => b.addEventListener("click", () => salvaCor(b.dataset.cor)));
$("picker").addEventListener("input", (e) => salvaCor(e.target.value.toLowerCase()));
$("hex").addEventListener("input", (e) => {
  const cor = normalizaHex(e.target.value);
  if (cor) salvaCor(cor);
  else $("hexMsg").textContent = "Hex inválido — use 3 ou 6 dígitos";
});
$("hex").addEventListener("blur", () => {
  chrome.storage.local.get(DEFAULTS, (s) => mostraCor(normalizaHex(s.cor) || DEFAULTS.cor));
});

$("resetPos").addEventListener("click", () => {
  chrome.storage.local.set({ resetPos: Date.now() }, () => aviso("Posição redefinida ✓"));
});
