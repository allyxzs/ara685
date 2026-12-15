// pagina.ts — a interface-objeto do ARA 685: uma pianola.
//
// O gabinete é de madeira escura com placa de latão; no meio, a fita
// de papel creme corre entre dois cilindros (o rolo que desenrola à
// esquerda, o que enrola à direita) e passa sob a barra de leitura
// com seus pinos. Cada passo da simulação é um furo alongado na fita,
// colorido pelo tipo; passo pulado pela condição é furo vazado,
// tracejado. Tocar uma macro = rodar o dry-run e ver a fita avançar.
// Nada executa de verdade: é a fita passando, sem piano ligado.

import { executarDemo } from "./demo.ts";
import { COR_TIPO } from "./grafico.ts";
import { TIPOS_PASSO } from "./macros.ts";

export function paginaHtml(): string {
  const demo = executarDemo();
  const dados = JSON.stringify({
    biblioteca: demo.biblioteca,
    simulacao: demo.simulacao,
    cores: COR_TIPO,
    tipos: TIPOS_PASSO,
  }).replace(/</g, "\\u003c");

  const legenda = TIPOS_PASSO.map(
    (tipo) =>
      `<span class="legenda-item"><i style="background:${COR_TIPO[tipo]}"></i>${tipo}</span>`,
  ).join("");

  const catalogo = demo.biblioteca.macros
    .map(
      (m) =>
        `<button class="rolo" data-macro="${m.nome}"><b>${m.nome}</b><small>${m.descricao ?? ""}</small><em>${(m.tags ?? []).join(" · ")}</em></button>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 685 · Macros Universais — a pianola de sequências</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #241a10; color: #f3e5c3;
         font-family: Georgia, "Times New Roman", serif; }
  .gabinete { max-width: 1080px; margin: 0 auto; padding: 18px 18px 40px;
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.14) 0 2px, transparent 2px 90px),
      linear-gradient(180deg, #4a3420, #3a2a1c 30%, #2e2013);
    border-left: 10px solid #1d130a; border-right: 10px solid #1d130a;
    min-height: 100vh; }
  .placa { text-align: center; margin: 6px auto 4px; max-width: 640px;
    background: linear-gradient(180deg, #d9b45f, #b98f35 55%, #d9b45f);
    color: #3a2a10; border: 2px solid #8a6a24; border-radius: 8px;
    padding: 10px 18px 8px; box-shadow: inset 0 1px 0 #f4e2a8, 0 3px 8px rgba(0,0,0,.5); }
  .placa h1 { margin: 0; font-size: 26px; letter-spacing: .04em; }
  .placa p { margin: 2px 0 0; font-style: italic; font-size: 14px; }
  .aviso { text-align: center; color: #cbb98f; font-size: 13px; margin: 10px 0 14px; }
  .janela { display: flex; align-items: stretch; gap: 0;
    background: #17100a; border: 3px solid #120c06; border-radius: 10px;
    padding: 14px 10px; box-shadow: inset 0 0 30px #000; }
  .cilindro { flex: 0 0 54px; border-radius: 27px; position: relative;
    background:
      repeating-linear-gradient(180deg, #e8d9ae 0 7px, #cdb67f 7px 9px);
    border: 2px solid #8a7648; }
  .cilindro::before, .cilindro::after { content: ""; position: absolute;
    left: 50%; transform: translateX(-50%); width: 30px; height: 30px;
    border-radius: 50%; background: radial-gradient(circle, #d9b45f 0 6px, #7a5c22 7px 12px, #4a3814 13px); }
  .cilindro::before { top: -8px; } .cilindro::after { bottom: -8px; }
  .fita-moldura { flex: 1; overflow: hidden; position: relative;
    background: #f6ecd2; border-top: 2px solid #d8c69a; border-bottom: 2px solid #d8c69a; }
  .fita { position: relative; padding: 16px 30px; min-height: 268px;
    transition: transform 1.2s ease-in-out; }
  .fita::before, .fita::after { content: ""; position: absolute; left: 0; right: 0; height: 8px;
    background-image: radial-gradient(circle, #c9b483 2.4px, transparent 2.8px);
    background-size: 34px 8px; background-repeat: repeat-x; }
  .fita::before { top: 3px; } .fita::after { bottom: 3px; }
  .linha-tipo { display: flex; align-items: center; height: 26px;
    border-bottom: 1px solid #e3d3a8; }
  .linha-tipo:last-child { border-bottom: none; }
  .rotulo { flex: 0 0 76px; text-align: right; padding-right: 10px;
    color: #7a6438; font-size: 12px; font-style: italic; }
  .furos { position: relative; flex: 1; height: 100%; }
  .furo { position: absolute; top: 50%; transform: translate(-50%, -50%);
    width: 11px; height: 17px; border-radius: 6px; border: none; cursor: pointer;
    padding: 0; }
  .furo.pulado { background: #f6ecd2 !important; border: 2px dashed currentColor; }
  .furo.lendo { outline: 2px solid #3a2a10; outline-offset: 2px; }
  .barra-leitura { position: absolute; top: 0; bottom: 0; left: 118px; width: 3px;
    background: rgba(58,42,16,.55); pointer-events: none; }
  .barra-leitura::before { content: "▼"; position: absolute; top: -2px; left: -6px;
    color: #3a2a10; font-size: 12px; }
  .legenda { display: flex; flex-wrap: wrap; gap: 6px 14px; justify-content: center;
    margin: 12px 0 4px; font-size: 13px; color: #e8d9ae; }
  .legenda-item i { display: inline-block; width: 9px; height: 14px; border-radius: 5px;
    margin-right: 5px; vertical-align: -2px; }
  .mesa { display: grid; grid-template-columns: 300px 1fr; gap: 18px; margin-top: 18px; }
  @media (max-width: 760px) { .mesa { grid-template-columns: 1fr; } }
  .catalogo h2, .folha h2 { font-size: 16px; margin: 0 0 8px; color: #d9b45f;
    letter-spacing: .06em; text-transform: uppercase; }
  .rolo { display: block; width: 100%; text-align: left; margin-bottom: 8px;
    background: linear-gradient(180deg, #f6ecd2, #e9d9ae); color: #3a2a10;
    border: 1px solid #b39b5e; border-left: 14px solid #8a6a24; border-radius: 4px;
    padding: 8px 10px; font-family: inherit; cursor: pointer; }
  .rolo b { display: block; font-size: 15px; }
  .rolo small { display: block; font-style: italic; color: #6a5527; }
  .rolo em { font-size: 12px; color: #8a6a24; }
  .rolo.ativo { outline: 2px solid #d9b45f; }
  .controles { display: flex; flex-wrap: wrap; gap: 10px; align-items: end;
    margin-bottom: 12px; }
  .controles label { font-size: 13px; color: #cbb98f; display: block; }
  .controles input, .controles select { font-family: inherit; font-size: 15px;
    background: #f6ecd2; color: #3a2a10; border: 1px solid #b39b5e;
    border-radius: 4px; padding: 6px 8px; }
  .tocar { font-family: inherit; font-size: 16px; cursor: pointer;
    background: linear-gradient(180deg, #d9b45f, #b98f35); color: #3a2a10;
    border: 2px solid #8a6a24; border-radius: 20px; padding: 8px 22px; }
  .folha-papel { background: #fbf4de; color: #33270f; border-radius: 3px;
    padding: 14px 18px; box-shadow: 0 4px 14px rgba(0,0,0,.45);
    font-size: 14.5px; line-height: 1.55; }
  .folha-papel ol { margin: 0; padding-left: 26px; }
  .folha-papel .pulado { color: #9a8a63; text-decoration: line-through dotted; }
  .folha-papel .tempo { color: #8a6a24; font-size: 12.5px; }
  .resumo { margin-top: 10px; border-top: 1px dashed #b39b5e; padding-top: 8px;
    font-style: italic; }
  #detalhe { min-height: 22px; text-align: center; color: #e8d9ae;
    font-style: italic; margin-top: 8px; font-size: 14px; }
  footer { text-align: center; color: #8a7648; font-size: 12.5px; margin-top: 26px; }
</style>
</head>
<body>
<div class="gabinete">
  <div class="placa">
    <h1>ARA 685 · Macros Universais</h1>
    <p>sequências de ações reutilizáveis em qualquer app — a pianola toca, nada executa</p>
  </div>
  <p class="aviso">Cada furo da fita é um passo da simulação (dry-run). Furo vazado = passo pulado pela condição. Clique num furo para ler o passo.</p>

  <div class="janela">
    <div class="cilindro" aria-hidden="true"></div>
    <div class="fita-moldura">
      <div class="fita" id="fita"></div>
      <div class="barra-leitura" aria-hidden="true"></div>
    </div>
    <div class="cilindro" aria-hidden="true"></div>
  </div>
  <div class="legenda">${legenda}</div>
  <p id="detalhe">fita carregada: “comecar-o-dia” em modo foco</p>

  <div class="mesa">
    <section class="catalogo">
      <h2>Catálogo de rolos</h2>
      ${catalogo}
    </section>
    <section class="folha">
      <h2>Folha da simulação</h2>
      <form class="controles" id="controles">
        <span><label for="projeto">projeto</label>
          <input id="projeto" value="ara685" size="12"></span>
        <span><label for="modo">modo</label>
          <select id="modo"><option value="foco">foco</option>
          <option value="conversa">conversa</option></select></span>
        <button class="tocar" type="submit">▶ tocar a fita (simular)</button>
      </form>
      <div class="folha-papel" id="folha"></div>
    </section>
  </div>
  <footer>ARA 685 · só nesta máquina, 127.0.0.1:6850 · dry-run sempre: nenhum app abre, nenhuma tecla é pressionada</footer>
</div>
<script>
const DADOS = ${dados};
let macroAtual = "comecar-o-dia";
const fita = document.getElementById("fita");
const folha = document.getElementById("folha");
const detalhe = document.getElementById("detalhe");

function desenharFita(simulacao) {
  fita.innerHTML = "";
  const total = simulacao.trace.length;
  for (const tipo of DADOS.tipos) {
    const linha = document.createElement("div");
    linha.className = "linha-tipo";
    const rotulo = document.createElement("span");
    rotulo.className = "rotulo";
    rotulo.textContent = tipo;
    const furos = document.createElement("div");
    furos.className = "furos";
    for (const entrada of simulacao.trace) {
      if (entrada.tipo !== tipo) continue;
      const furo = document.createElement("button");
      furo.className = "furo" + (entrada.status === "pulado" ? " pulado" : "");
      furo.style.left = ((entrada.ordem - 0.5) / total * 100) + "%";
      furo.style.background = DADOS.cores[tipo];
      furo.style.color = DADOS.cores[tipo];
      furo.title = entrada.ordem + ". " + entrada.descricao;
      furo.addEventListener("click", () => {
        detalhe.textContent = "passo " + entrada.ordem + " (" + entrada.macro + ", " +
          entrada.tipo + (entrada.status === "pulado" ? ", pulado" : "") + "): " +
          entrada.descricao + " — " + entrada.duracaoMs + " ms estimados";
      });
      furos.appendChild(furo);
    }
    linha.appendChild(rotulo);
    linha.appendChild(furos);
    fita.appendChild(linha);
  }
  // A fita avança sob a barra de leitura e volta ao início.
  fita.style.transform = "translateX(-26px)";
  setTimeout(() => { fita.style.transform = "translateX(0)"; }, 60);
}

function desenharFolha(simulacao) {
  const itens = simulacao.trace.map((e) =>
    '<li class="' + e.status + '">' + "&nbsp;&nbsp;".repeat(e.profundidade) +
    e.descricao.replace(/</g, "&lt;") +
    ' <span class="tempo">' + (e.status === "pulado" ? "pulado" : e.duracaoMs + " ms") +
    "</span></li>").join("");
  folha.innerHTML = "<ol>" + itens + "</ol>" +
    '<p class="resumo">Total estimado: ' + simulacao.duracaoTotalMs + " ms · " +
    simulacao.passosSimulados + " passos simulados, " + simulacao.passosPulados +
    " pulados · uso: " + Object.entries(simulacao.usoPorMacro)
      .map(([n, v]) => n + " ×" + v).join(", ") + "</p>";
}

async function tocar() {
  const parametros = {
    projeto: document.getElementById("projeto").value,
    modo: document.getElementById("modo").value,
  };
  const resposta = await fetch("/api/simular", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ biblioteca: DADOS.biblioteca, macro: macroAtual, parametros }),
  });
  const dados = await resposta.json();
  if (!resposta.ok) {
    detalhe.textContent = "a fita emperrou: " + (dados.erro || resposta.status);
    return;
  }
  desenharFita(dados.simulacao);
  desenharFolha(dados.simulacao);
  detalhe.textContent = "tocando “" + macroAtual + "” (simulação — nada executou)";
}

document.querySelectorAll(".rolo").forEach((botao) => {
  if (botao.dataset.macro === macroAtual) botao.classList.add("ativo");
  botao.addEventListener("click", () => {
    macroAtual = botao.dataset.macro;
    document.querySelectorAll(".rolo").forEach((b) => b.classList.toggle("ativo", b === botao));
    tocar();
  });
});
document.getElementById("controles").addEventListener("submit", (ev) => {
  ev.preventDefault();
  tocar();
});

desenharFita(DADOS.simulacao);
desenharFolha(DADOS.simulacao);
</script>
</body>
</html>
`;
}
