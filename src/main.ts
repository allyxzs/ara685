// main.ts — CLI do ARA 685 Macros Universais.
//
//   bin/ara685 demo [--json]
//   bin/ara685 simular <biblioteca.json> --macro nome [--param k=v ...] [--json]
//   bin/ara685 validar <biblioteca.json> [--json]
//   bin/ara685 buscar <biblioteca.json> [--tag foco | termo] [--json]
//   bin/ara685 grafico [arquivo]
//   bin/ara685 serve [--porta 6850]
//
// Simular é dry-run sempre: o trace mostra o que a sequência faria,
// com tempos estimados, sem abrir app, pressionar tecla ou rodar
// comando algum.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import {
  bibliotecaDeJson,
  buscar,
  buscarPorTag,
  estatisticas,
  formatarMs,
  simular,
  validarBiblioteca,
  ErroMacro,
} from "./macros.ts";
import type { Biblioteca } from "./macros.ts";

export { VERSAO };

const AJUDA = `ARA 685 · Macros Universais ${VERSAO}
A fita perfurada passa pela pianola — e nada executa de verdade.

Sequências de ações reutilizáveis em qualquer app, do jeito local e
privado: uma biblioteca JSON de macros com passos parametrizados
({{variavel}}), composição (macro chama macro, com detecção de
ciclo), condições (se variável == valor, roda um ramo e pula o
outro) e simulação dry-run com trace passo a passo e tempos
estimados. Nenhum passo é executado: nenhum app abre, nenhuma tecla
é pressionada, nenhum comando roda.

Uso:
  ./bin/ara685 demo                    demonstração offline (biblioteca fictícia)
  ./bin/ara685 demo --json             a mesma demo em JSON
  ./bin/ara685 simular exemplo/biblioteca.json --macro comecar-o-dia --param projeto=ara685 --param modo=foco
  ./bin/ara685 simular exemplo/biblioteca.json --macro comecar-o-dia --param projeto=ara685 --json
  ./bin/ara685 validar exemplo/biblioteca.json
  ./bin/ara685 buscar exemplo/biblioteca.json --tag trabalho
  ./bin/ara685 buscar exemplo/biblioteca.json editor
  ./bin/ara685 grafico                 imprime assets/grafico.svg
  ./bin/ara685 grafico arq.svg         grava o gráfico em arq.svg
  ./bin/ara685 serve                   pianola web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara685 --version               versão
  ./bin/ara685 help                    esta ajuda

Tipos de passo: abrir, tecla, texto, clique, espera, comando
(só descrito), definir, macro (chama outra) e condicao
(se/entao/senao, operadores ==, !=, contem, >, <).
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function parametros(args: string[]): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--param") {
      const par = args[i + 1] ?? "";
      const igual = par.indexOf("=");
      if (igual <= 0) {
        throw new ErroMacro(`--param espera nome=valor (veio "${par}")`);
      }
      resultado[par.slice(0, igual)] = par.slice(igual + 1);
      i += 1;
    }
  }
  return resultado;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--macro", "--param", "--tag", "--porta"]);
  const resultado: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) {
      i += 1;
    } else if (!args[i].startsWith("--")) {
      resultado.push(args[i]);
    }
  }
  return resultado;
}

function lerBiblioteca(caminho: string | undefined): Biblioteca {
  if (!caminho) {
    throw new ErroMacro("informe o arquivo da biblioteca (ex.: exemplo/biblioteca.json)");
  }
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    throw new ErroMacro(`não consegui ler "${caminho}"`);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroMacro(`"${caminho}" não é JSON válido`);
  }
  return bibliotecaDeJson(dados);
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "version":
        console.log(`ara685 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, ...demo }, null, 2));
        } else {
          process.stdout.write(relatorioDemo(demo));
        }
        return 0;
      }
      case "simular": {
        const biblioteca = lerBiblioteca(posicionais(args)[0]);
        const nome = opcao(args, "--macro");
        if (!nome) throw new ErroMacro("informe --macro nome-da-macro");
        const resultado = simular(biblioteca, nome, parametros(args));
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, simulacao: resultado }, null, 2));
        } else {
          console.log(
            `Simulação (dry-run) de "${nome}" — nada foi executado:`,
          );
          for (const e of resultado.trace) {
            const recuo = "  ".repeat(e.profundidade);
            const marca = e.status === "pulado" ? "pulado  " : "simulado";
            const tempo =
              e.status === "pulado" ? "     —" : formatarMs(e.duracaoMs).padStart(7);
            console.log(
              `  ${String(e.ordem).padStart(2)}. [${marca}] ${tempo}  ${recuo}${e.descricao}`,
            );
          }
          console.log(
            `\nTotal estimado: ${formatarMs(resultado.duracaoTotalMs)} · ` +
              `${resultado.passosSimulados} passos simulados, ` +
              `${resultado.passosPulados} pulados`,
          );
          console.log(
            `Uso por macro: ${Object.entries(resultado.usoPorMacro)
              .map(([n, v]) => `${n} ×${v}`)
              .join(", ")}`,
          );
        }
        return 0;
      }
      case "validar": {
        const biblioteca = lerBiblioteca(posicionais(args)[0]);
        const validacao = validarBiblioteca(biblioteca);
        const stats = estatisticas(biblioteca);
        if (args.includes("--json")) {
          console.log(
            JSON.stringify({ ok: validacao.ok, validacao, estatisticas: stats }, null, 2),
          );
        } else {
          console.log(
            `Biblioteca: ${stats.totalMacros} macros, ${stats.totalPassos} passos, ` +
              `profundidade de composição ${stats.profundidadeMaxima}`,
          );
          console.log(
            `Passos por tipo: ${Object.entries(stats.passosPorTipo)
              .map(([t, n]) => `${t} ${n}`)
              .join(", ")}`,
          );
          console.log(
            `Macros por tag: ${Object.entries(stats.macrosPorTag)
              .map(([t, n]) => `${t} ${n}`)
              .join(", ") || "nenhuma"}`,
          );
          for (const problema of validacao.problemas) {
            console.log(`  PROBLEMA: ${problema.mensagem}`);
          }
          for (const aviso of validacao.avisos) {
            console.log(`  aviso: ${aviso.mensagem}`);
          }
          console.log(validacao.ok ? "Validação: ok" : "Validação: COM PROBLEMAS");
        }
        return validacao.ok ? 0 : 1;
      }
      case "buscar": {
        const [arquivo, termo] = posicionais(args);
        const biblioteca = lerBiblioteca(arquivo);
        const tag = opcao(args, "--tag");
        const achadas = tag ? buscarPorTag(biblioteca, tag) : buscar(biblioteca, termo ?? "");
        if (args.includes("--json")) {
          console.log(
            JSON.stringify({ ok: true, macros: achadas.map((m) => m.nome) }, null, 2),
          );
        } else if (achadas.length === 0) {
          console.log("Nenhuma macro encontrada.");
        } else {
          for (const macro of achadas) {
            console.log(
              `${macro.nome} — ${macro.descricao ?? "sem descrição"} ` +
                `[${(macro.tags ?? []).join(", ")}]`,
            );
          }
        }
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais(args)[0];
        if (destino) {
          writeFileSync(destino, svg);
          console.log(`gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve": {
        const portaTexto = opcao(args, "--porta");
        const porta = portaTexto ? Number(portaTexto) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroMacro(`porta inválida: "${portaTexto}"`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: "${comando}"\n`);
        console.log(AJUDA);
        return 1;
    }
  } catch (erro) {
    console.error(`erro: ${erro instanceof Error ? erro.message : String(erro)}`);
    return 1;
  }
}

const executadoDireto =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (executadoDireto) {
  process.exitCode = executar(process.argv.slice(2));
}
