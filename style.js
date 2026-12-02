// CSS da barra, embutido em JS: assim é injetado direto no documento onde a barra
// ficar (janela principal do MK ou iframe), sem depender do CSS de content script.
window.MK_CSS = `
:root {
  /* Paleta MK: verde #63d391, petróleo #205266, escuro #1c2f35 */
  --mka-bg: #ffffff;
  --mka-fg: #1c2f35;
  --mka-border: #9fb6b8;
  --mka-accent: #63d391;
  --mka-accent-fg: #1c2f35;
  --mka-muted: #5f7a82;
  --mka-shadow: rgba(28, 47, 53, .22);
}
@media (prefers-color-scheme: dark) {
  :root {
    --mka-bg: #1c2f35;
    --mka-fg: #e6f2ee;
    --mka-border: #3b7087;
    --mka-muted: #8fb0b8;
    --mka-shadow: rgba(0, 0, 0, .55);
  }
}
.mka-bar {
  --mka-ico: color-mix(in srgb, var(--mka-accent) 60%, #000);
  position: fixed; right: 12px; bottom: 44px; z-index: 2147483000;
  display: flex; flex-direction: column; align-items: flex-start; gap: 6px;
  max-width: 96vw; padding: 6px 8px; margin: 0;
  background: var(--mka-bg); color: var(--mka-fg);
  border: 2px solid var(--mka-accent); border-radius: 10px;
  box-shadow: 0 2px 10px var(--mka-shadow);
  font: 600 12px/1 "Segoe UI", Arial, sans-serif;
}
@media (prefers-color-scheme: dark) {
  .mka-bar { --mka-ico: var(--mka-accent); }
}
.mka-bar, .mka-bar * { pointer-events: auto !important; box-sizing: border-box; }
.mka-bar.mka-off, .mka-bar .mka-off, .mka-bar.mka-away { display: none !important; }
.mka-bar button {
  all: unset; cursor: pointer; padding: 6px 10px; border-radius: 6px;
  border: 1px solid var(--mka-border); color: var(--mka-fg);
  display: inline-flex; align-items: center; gap: 6px;
  font: 600 12px/1 "Segoe UI", Arial, sans-serif;
}
.mka-bar .mka-ico { display: inline-flex; line-height: 0; color: var(--mka-ico); }
.mka-bar button:hover { border-color: var(--mka-accent); }
.mka-bar button.mka-lock, .mka-bar button:disabled {
  opacity: .45; cursor: not-allowed; border-style: dashed;
}
.mka-bar button.mka-lock:hover { border-color: var(--mka-border); }
.mka-bar button.mka-on { background: var(--mka-accent); color: var(--mka-accent-fg); border-color: var(--mka-accent); }
.mka-bar button.mka-on .mka-ico { color: var(--mka-accent-fg); }
.mka-bar .mka-grip {
  cursor: grab; padding: 2px 4px; font-size: 16px; line-height: 1;
  color: var(--mka-ico); user-select: none; touch-action: none;
}
.mka-bar .mka-grip:active { cursor: grabbing; }
.mka-bar .mka-info { color: var(--mka-muted); font-weight: 500; }
.mka-bar .mka-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.mka-bar .mka-lbl { color: var(--mka-muted); font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; padding: 0 2px; }
.mka-bar .mka-chip .mka-ico { display: none; }
/* barra reduzida: só ícones (os nomes ficam no tooltip) */
.mka-bar.mka-compact .mka-txt, .mka-bar.mka-compact .mka-lbl { display: none; }
.mka-bar.mka-compact button { padding: 7px 9px; gap: 0; }
.mka-bar.mka-compact .mka-chip .mka-ico { display: inline-flex; }
.mka-bar.mka-compact button.mka-chip { padding: 5px 8px; }
/* minimizar: botão na barra e bolha/quadrado quando minimizada */
.mka-bar .mka-minbtn { padding: 4px 6px; }
.mka-bar .mka-fab { display: none; }
.mka-bar.mka-min { padding: 0; gap: 0; border-radius: 50%; width: 44px; height: 44px; align-items: center; justify-content: center; overflow: visible; }
.mka-bar.mka-min.mka-square { border-radius: 10px; }
.mka-bar.mka-min .mka-row { display: none !important; }
.mka-bar.mka-min .mka-fab {
  display: flex; align-items: center; justify-content: center; position: relative;
  width: 100%; height: 100%; border-radius: inherit; cursor: grab; touch-action: none;
  color: var(--mka-accent-fg); background: var(--mka-accent); user-select: none;
}
.mka-bar.mka-min .mka-fab:active { cursor: grabbing; }
.mka-bar.mka-min .mka-fab svg { width: 20px; height: 20px; }
.mka-bar.mka-min .mka-fab.mka-act::after {
  content: ""; position: absolute; top: -2px; right: -2px; width: 12px; height: 12px;
  border-radius: 50%; background: #e5484d; border: 2px solid var(--mka-bg);
}
.mka-bar button.mka-chip { padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
.mka-bar button.mka-chip.mka-on { background: var(--mka-accent); color: var(--mka-accent-fg); border-color: var(--mka-accent); }
`;
