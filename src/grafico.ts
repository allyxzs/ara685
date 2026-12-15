// grafico.ts — SVG determinístico gerado pelo próprio código:
// a fita perfurada da simulação da demo. Cada coluna é um passo do
// trace; cada linha é um tipo de passo; o furo colorido marca o tipo
// (furo vazado = passo pulado pela condição). Abaixo, o tempo
// estimado acumulado por macro chamada. Sem relógio, sem aleatório:
// byte a byte igual a cada geração.

import { executarDemo } from "./demo.ts";
import { TIPOS_PASSO } from "./macros.ts";
import type { TipoPasso } from "./macros.ts";

export const COR_TIPO: Record<TipoPasso, string> = {
  abrir: "#b3392e",
  tecla: "#2e5f8a",
  texto: "#3d7a44",
  clique: "#c77b1e",
  espera: "#7a6a53",
  comando: "#5b3a8a",
  definir: "#1e7a7a",
  macro: "#a8326e",
  condicao: "#222222",
};

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const demo = executarDemo();
  const trace = demo.simulacao.trace;
  const colunas = trace.length;
  const larguraColuna = 34;
  const margemEsq = 92;
  const margemTopo = 64;
  const alturaLinha = 26;
  const largura = margemEsq + colunas * larguraColuna + 24;
  const alturaFita = TIPOS_PASSO.length * alturaLinha;
  const altura = margemTopo + alturaFita + 120;

  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">`,
  );
  partes.push(`<rect width="${largura}" height="${altura}" fill="#3a2a1c"/>`);
  partes.push(
    `<text x="24" y="34" font-family="Georgia, serif" font-size="19" fill="#f3e5c3">ARA 685 · a fita de “comecar-o-dia” (modo foco)</text>`,
  );
  partes.push(
    `<text x="24" y="54" font-family="Georgia, serif" font-size="12" fill="#cbb98f">dry-run: cada coluna é um passo do trace; furo vazado = pulado pela condição</text>`,
  );

  // A fita de papel creme.
  const fitaX = margemEsq - 14;
  const fitaY = margemTopo - 10;
  const fitaLargura = colunas * larguraColuna + 28;
  const fitaAltura = alturaFita + 20;
  partes.push(
    `<rect x="${fitaX}" y="${fitaY}" width="${fitaLargura}" height="${fitaAltura}" rx="4" fill="#f6ecd2" stroke="#d8c69a"/>`,
  );
  // Fileiras de furos de tração nas bordas da fita.
  for (let i = 0; i < colunas; i++) {
    const cx = margemEsq + i * larguraColuna + larguraColuna / 2;
    for (const cy of [fitaY + 7, fitaY + fitaAltura - 7]) {
      partes.push(`<circle cx="${cx}" cy="${cy}" r="2.4" fill="#c9b483"/>`);
    }
  }
  // Rótulos das linhas (tipos) e furos.
  TIPOS_PASSO.forEach((tipo, linha) => {
    const cy = margemTopo + linha * alturaLinha + alturaLinha / 2;
    partes.push(
      `<text x="${margemEsq - 22}" y="${cy + 4}" text-anchor="end" font-family="Georgia, serif" font-size="12" fill="#f3e5c3">${tipo}</text>`,
    );
    partes.push(
      `<line x1="${fitaX + 6}" y1="${cy}" x2="${fitaX + fitaLargura - 6}" y2="${cy}" stroke="#e3d3a8" stroke-width="1"/>`,
    );
  });
  for (const entrada of trace) {
    const cx = margemEsq + (entrada.ordem - 1) * larguraColuna + larguraColuna / 2;
    const linha = TIPOS_PASSO.indexOf(entrada.tipo);
    const cy = margemTopo + linha * alturaLinha + alturaLinha / 2;
    const cor = COR_TIPO[entrada.tipo];
    if (entrada.status === "pulado") {
      partes.push(
        `<circle cx="${cx}" cy="${cy}" r="7" fill="#f6ecd2" stroke="${cor}" stroke-width="2" stroke-dasharray="3 2"><title>${escapar(entrada.descricao)} (pulado)</title></circle>`,
      );
    } else {
      // Furo alongado, como o rasgo da fita de pianola.
      partes.push(
        `<rect x="${cx - 5}" y="${cy - 8}" width="10" height="16" rx="5" fill="${cor}"><title>${entrada.ordem}. ${escapar(entrada.descricao)}</title></rect>`,
      );
    }
    partes.push(
      `<text x="${cx}" y="${fitaY + fitaAltura + 16}" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#cbb98f">${entrada.ordem}</text>`,
    );
  }

  // Tempo estimado acumulado por macro (só passos simulados).
  const tempoPorMacro = new Map<string, number>();
  for (const entrada of trace) {
    if (entrada.status !== "simulado") continue;
    tempoPorMacro.set(
      entrada.macro,
      (tempoPorMacro.get(entrada.macro) ?? 0) + entrada.duracaoMs,
    );
  }
  const baseY = fitaY + fitaAltura + 44;
  const maior = Math.max(1, ...tempoPorMacro.values());
  partes.push(
    `<text x="24" y="${baseY}" font-family="Georgia, serif" font-size="13" fill="#f3e5c3">Tempo estimado por macro na simulação (ms)</text>`,
  );
  [...tempoPorMacro.entries()].forEach(([nome, ms], i) => {
    const y = baseY + 14 + i * 20;
    const larguraBarra = Math.round((ms / maior) * (largura - margemEsq - 140));
    partes.push(
      `<text x="${margemEsq - 22}" y="${y + 11}" text-anchor="end" font-family="Georgia, serif" font-size="11" fill="#cbb98f">${escapar(nome)}</text>`,
    );
    partes.push(
      `<rect x="${margemEsq}" y="${y}" width="${larguraBarra}" height="13" rx="3" fill="#c9a24b"/>`,
    );
    partes.push(
      `<text x="${margemEsq + larguraBarra + 8}" y="${y + 11}" font-family="Georgia, serif" font-size="11" fill="#f3e5c3">${ms} ms</text>`,
    );
  });

  partes.push("</svg>");
  return partes.join("\n") + "\n";
}
