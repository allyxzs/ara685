// demo.ts — demonstração determinística e offline do ARA 685.
// Biblioteca fictícia fixa (data de referência 2026-12-15): uma macro
// de "começar o dia" que compõe outras duas, usa variáveis {{...}} e
// desvia por condição conforme o modo. Só simulação — nada executa.

import {
  buscarPorTag,
  estatisticas,
  formatarMs,
  simular,
  validarBiblioteca,
} from "./macros.ts";
import type { Biblioteca, ResultadoSimulacao } from "./macros.ts";

export const DATA_REFERENCIA = "2026-12-15";

export const BIBLIOTECA_DEMO: Biblioteca = {
  macros: [
    {
      nome: "preparar-editor",
      descricao: "Abre o editor no projeto e posiciona o cursor",
      tags: ["editor", "trabalho"],
      parametros: { projeto: "projeto-sem-nome", arquivo: "README.md" },
      passos: [
        { tipo: "abrir", alvo: "editor de código" },
        { tipo: "espera", ms: 900 },
        { tipo: "tecla", valor: "ctrl+p" },
        { tipo: "texto", valor: "{{projeto}}/{{arquivo}}" },
        { tipo: "tecla", valor: "enter" },
      ],
    },
    {
      nome: "silenciar-avisos",
      descricao: "Liga o modo foco e fecha as abas de conversa",
      tags: ["foco", "trabalho"],
      parametros: { minutos: "50" },
      passos: [
        { tipo: "clique", alvo: "ícone de notificações" },
        { tipo: "clique", alvo: "botão não perturbe por {{minutos}} min" },
        { tipo: "tecla", valor: "ctrl+shift+m" },
      ],
    },
    {
      nome: "comecar-o-dia",
      descricao: "Sequência da manhã: editor, foco ou conversa, registro",
      tags: ["rotina", "trabalho"],
      parametros: { projeto: "", modo: "foco", autor: "Thiago" },
      passos: [
        { tipo: "definir", variavel: "saudacao", valor: "Bom dia, {{autor}}" },
        {
          tipo: "macro",
          macro: "preparar-editor",
          parametros: { projeto: "{{projeto}}", arquivo: "notas-de-hoje.md" },
        },
        {
          tipo: "condicao",
          se: { variavel: "modo", operador: "==", valor: "foco" },
          entao: [
            { tipo: "macro", macro: "silenciar-avisos", parametros: { minutos: "90" } },
            { tipo: "texto", valor: "{{saudacao}} — modo foco ligado." },
          ],
          senao: [
            { tipo: "abrir", alvo: "app de conversa da equipe" },
            { tipo: "texto", valor: "{{saudacao}}, pessoal!" },
          ],
        },
        { tipo: "comando", valor: "git -C {{projeto}} status" },
      ],
    },
    {
      nome: "encerrar-o-dia",
      descricao: "Salva tudo, registra o resumo e fecha o editor",
      tags: ["rotina", "editor"],
      parametros: { projeto: "" },
      passos: [
        { tipo: "tecla", valor: "ctrl+k s" },
        { tipo: "comando", valor: "git -C {{projeto}} add -A && git -C {{projeto}} commit -m resumo-do-dia" },
        { tipo: "espera", ms: 600 },
        { tipo: "tecla", valor: "ctrl+q" },
      ],
    },
  ],
};

export interface ResultadoDemo {
  dataReferencia: string;
  biblioteca: Biblioteca;
  validacao: ReturnType<typeof validarBiblioteca>;
  simulacao: ResultadoSimulacao;
  simulacaoConversa: ResultadoSimulacao;
  estatisticas: ReturnType<typeof estatisticas>;
  tagTrabalho: string[];
}

export function executarDemo(): ResultadoDemo {
  const parametros = { projeto: "ara685", modo: "foco" };
  return {
    dataReferencia: DATA_REFERENCIA,
    biblioteca: BIBLIOTECA_DEMO,
    validacao: validarBiblioteca(BIBLIOTECA_DEMO),
    simulacao: simular(BIBLIOTECA_DEMO, "comecar-o-dia", parametros),
    simulacaoConversa: simular(BIBLIOTECA_DEMO, "comecar-o-dia", {
      projeto: "ara685",
      modo: "conversa",
    }),
    estatisticas: estatisticas(BIBLIOTECA_DEMO),
    tagTrabalho: buscarPorTag(BIBLIOTECA_DEMO, "trabalho").map((m) => m.nome),
  };
}

function linhasTrace(simulacao: ResultadoSimulacao): string[] {
  return simulacao.trace.map((e) => {
    const recuo = "  ".repeat(e.profundidade);
    const marca = e.status === "pulado" ? "pulado  " : "simulado";
    const tempo =
      e.status === "pulado" ? "     —" : formatarMs(e.duracaoMs).padStart(7);
    return `  ${String(e.ordem).padStart(2)}. [${marca}] ${tempo}  ${recuo}${e.descricao}`;
  });
}

export function relatorioDemo(demo: ResultadoDemo = executarDemo()): string {
  const s = demo.simulacao;
  const st = demo.estatisticas;
  const linhas: string[] = [
    `ARA 685 · Macros Universais — demo (dry-run, nada é executado)`,
    `Data de referência: ${demo.dataReferencia} · biblioteca fictícia local`,
    "",
    `Biblioteca: ${st.totalMacros} macros, ${st.totalPassos} passos, ` +
      `profundidade de composição ${st.profundidadeMaxima}, ` +
      `validação ${demo.validacao.ok ? "ok" : "COM PROBLEMAS"}`,
    `Busca pela tag "trabalho": ${demo.tagTrabalho.join(", ")}`,
    `Macro mais chamada por outras: ${st.maisChamada ?? "nenhuma"}`,
    "",
    `Simulação de "comecar-o-dia" com projeto="ara685", modo="foco":`,
    ...linhasTrace(s),
    "",
    `Total estimado: ${formatarMs(s.duracaoTotalMs)} · ` +
      `${s.passosSimulados} passos simulados, ${s.passosPulados} pulados pela condição`,
    `Uso nesta simulação: ${Object.entries(s.usoPorMacro)
      .map(([nome, vezes]) => `${nome} ×${vezes}`)
      .join(", ")}`,
    "",
    `Com modo="conversa", o outro ramo roda: ` +
      `${demo.simulacaoConversa.passosSimulados} passos, ` +
      `${demo.simulacaoConversa.passosPulados} pulados, ` +
      `total ${formatarMs(demo.simulacaoConversa.duracaoTotalMs)}.`,
    "",
    "Isto foi só a fita passando pela pianola: nenhum app abriu,",
    "nenhuma tecla foi pressionada e nenhum comando rodou.",
  ];
  return linhas.join("\n") + "\n";
}
