import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buscar,
  buscarPorTag,
  detectarCiclos,
  estatisticas,
  simular,
  substituir,
  validarBiblioteca,
  variaveisDe,
  ErroMacro,
} from "../src/macros.ts";
import type { Biblioteca } from "../src/macros.ts";

const BIB: Biblioteca = {
  macros: [
    {
      nome: "saudar",
      descricao: "Digita uma saudação",
      tags: ["texto", "rotina"],
      parametros: { nome: "mundo" },
      passos: [{ tipo: "texto", valor: "olá, {{nome}}!" }],
    },
    {
      nome: "manha",
      descricao: "Rotina da manhã",
      tags: ["rotina"],
      parametros: { nome: "", modo: "foco" },
      passos: [
        { tipo: "macro", macro: "saudar", parametros: { nome: "{{nome}}" } },
        {
          tipo: "condicao",
          se: { variavel: "modo", operador: "==", valor: "foco" },
          entao: [{ tipo: "tecla", valor: "ctrl+shift+m" }],
          senao: [{ tipo: "abrir", alvo: "conversa" }],
        },
        { tipo: "espera", ms: 250 },
      ],
    },
  ],
};

test("variaveisDe acha {{nome}} sem repetir e na ordem", () => {
  assert.deepEqual(variaveisDe("{{b}} e {{ a }} e {{b}}"), ["b", "a"]);
  assert.deepEqual(variaveisDe("sem variáveis"), []);
});

test("substituir troca variáveis e erra sem valor", () => {
  assert.equal(substituir("oi {{nome}}", { nome: "Ana" }, "teste"), "oi Ana");
  assert.throws(() => substituir("oi {{nome}}", {}, "teste"), ErroMacro);
});

test("simular compõe macros, substitui parâmetros e soma tempos", () => {
  const r = simular(BIB, "manha", { nome: "Ana" });
  assert.equal(r.dryRun, true);
  const descricoes = r.trace.map((e) => e.descricao);
  assert.ok(descricoes.some((d) => d === 'digitar "olá, Ana!"'));
  assert.ok(descricoes.some((d) => d.includes("tecla ctrl+shift+m")));
  // o ramo senao entra como pulado, sem tempo
  const pulado = r.trace.find((e) => e.status === "pulado");
  assert.equal(pulado?.descricao, "abrir conversa");
  assert.equal(pulado?.duracaoMs, 0);
  assert.equal(r.passosPulados, 1);
  // texto "olá, Ana!" = 9 caracteres × 45 ms; tecla 180; espera 250; condição 5
  assert.equal(r.duracaoTotalMs, 9 * 45 + 180 + 250 + 5);
  assert.deepEqual(r.usoPorMacro, { manha: 1, saudar: 1 });
  // inícios são acumulados e crescentes nos passos simulados
  const inicios = r.trace.filter((e) => e.status === "simulado").map((e) => e.inicioMs);
  assert.deepEqual(inicios, [...inicios].sort((a, b) => a - b));
});

test("condição falsa roda o senao e pula o entao", () => {
  const r = simular(BIB, "manha", { nome: "Ana", modo: "conversa" });
  assert.ok(r.trace.some((e) => e.descricao === "abrir conversa" && e.status === "simulado"));
  assert.ok(
    r.trace.some((e) => e.descricao.includes("ctrl+shift+m") && e.status === "pulado"),
  );
});

test("operadores contem, !=, > e < avaliam de verdade", () => {
  const bib: Biblioteca = {
    macros: [
      {
        nome: "teste",
        parametros: { nivel: "7", titulo: "relatório final" },
        passos: [
          {
            tipo: "condicao",
            se: { variavel: "nivel", operador: ">", valor: "5" },
            entao: [{ tipo: "tecla", valor: "a" }],
            senao: [{ tipo: "tecla", valor: "b" }],
          },
          {
            tipo: "condicao",
            se: { variavel: "titulo", operador: "contem", valor: "final" },
            entao: [{ tipo: "tecla", valor: "c" }],
          },
          {
            tipo: "condicao",
            se: { variavel: "nivel", operador: "!=", valor: "7" },
            entao: [{ tipo: "tecla", valor: "d" }],
            senao: [{ tipo: "tecla", valor: "e" }],
          },
        ],
      },
    ],
  };
  const r = simular(bib, "teste");
  const teclas = r.trace
    .filter((e) => e.tipo === "tecla" && e.status === "simulado")
    .map((e) => e.descricao);
  assert.deepEqual(teclas, ["tecla a", "tecla c", "tecla e"]);
});

test("parâmetro com padrão é usado; sem padrão e sem valor é erro", () => {
  const comPadrao = simular(BIB, "saudar");
  assert.equal(comPadrao.trace[0].descricao, 'digitar "olá, mundo!"');
  assert.throws(() => simular(BIB, "manha"), /sem valor/);
});

test("definir grava variável para os passos seguintes", () => {
  const bib: Biblioteca = {
    macros: [
      {
        nome: "x",
        passos: [
          { tipo: "definir", variavel: "quem", valor: "equipe" },
          { tipo: "texto", valor: "oi, {{quem}}" },
        ],
      },
    ],
  };
  const r = simular(bib, "x");
  assert.equal(r.trace[1].descricao, 'digitar "oi, equipe"');
});

test("ciclo direto e indireto são detectados e barram a simulação", () => {
  const bib: Biblioteca = {
    macros: [
      { nome: "a", passos: [{ tipo: "macro", macro: "b" }] },
      { nome: "b", passos: [{ tipo: "macro", macro: "a" }] },
      { nome: "c", passos: [{ tipo: "macro", macro: "c" }] },
    ],
  };
  const ciclos = detectarCiclos(bib).map((c) => c.join("→"));
  assert.ok(ciclos.includes("a→b→a"));
  assert.ok(ciclos.includes("c→c"));
  const validacao = validarBiblioteca(bib);
  assert.equal(validacao.ok, false);
  assert.throws(() => simular(bib, "a"), /ciclo/);
});

test("validação pega duplicada, referência quebrada e passo incompleto", () => {
  const bib: Biblioteca = {
    macros: [
      { nome: "a", passos: [{ tipo: "macro", macro: "fantasma" }] },
      { nome: "a", passos: [{ tipo: "tecla" }] },
      { nome: "Nome Ruim", passos: [{ tipo: "espera", ms: -1 }] },
      { nome: "vazia", passos: [] },
    ],
  };
  const v = validarBiblioteca(bib);
  assert.equal(v.ok, false);
  const mensagens = v.problemas.map((p) => p.mensagem).join("\n");
  assert.match(mensagens, /duplicada/);
  assert.match(mensagens, /inexistente "fantasma"/);
  assert.match(mensagens, /exige o campo "valor"/);
  assert.match(mensagens, /nome de macro inválido/);
  assert.match(mensagens, /sem passos/);
});

test("validação avisa variável não declarada e parâmetro não usado", () => {
  const bib: Biblioteca = {
    macros: [
      {
        nome: "a",
        parametros: { esquecido: "x" },
        passos: [{ tipo: "texto", valor: "{{solto}}" }],
      },
    ],
  };
  const v = validarBiblioteca(bib);
  assert.equal(v.ok, true);
  assert.equal(v.avisos.length, 2);
});

test("busca por tag e busca livre ignoram acento e caixa", () => {
  assert.deepEqual(buscarPorTag(BIB, "ROTINA").map((m) => m.nome), ["saudar", "manha"]);
  assert.deepEqual(buscarPorTag(BIB, "nada"), []);
  assert.deepEqual(buscar(BIB, "saudacao").map((m) => m.nome), ["saudar"]);
  assert.deepEqual(buscar(BIB, "").map((m) => m.nome), ["saudar", "manha"]);
});

test("estatísticas contam passos, tags, chamadas e profundidade", () => {
  const st = estatisticas(BIB);
  assert.equal(st.totalMacros, 2);
  assert.equal(st.totalPassos, 6);
  assert.equal(st.passosPorTipo.texto, 1);
  assert.equal(st.passosPorTipo.condicao, 1);
  assert.equal(st.macrosPorTag.rotina, 2);
  assert.equal(st.maisChamada, "saudar");
  assert.equal(st.profundidadeMaxima, 2);
  assert.deepEqual(st.variaveisMaisUsadas[0], { nome: "nome", usos: 2 });
});

test("macro inexistente lista as que existem", () => {
  assert.throws(() => simular(BIB, "zzz"), /não existe.*saudar/);
});

test("comando é só descrito no trace, nunca executado", () => {
  const bib: Biblioteca = {
    macros: [{ nome: "x", passos: [{ tipo: "comando", valor: "rm -rf /" }] }],
  };
  const r = simular(bib, "x");
  assert.match(r.trace[0].descricao, /só descrito, nunca executado/);
});
