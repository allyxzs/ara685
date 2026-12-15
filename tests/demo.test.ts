import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { bibliotecaDeJson, simular } from "../src/macros.ts";

test("demo é determinística e válida", () => {
  const a = executarDemo();
  const b = executarDemo();
  assert.deepEqual(a, b);
  assert.equal(a.validacao.ok, true);
  assert.equal(a.dataReferencia, "2026-12-15");
  assert.equal(relatorioDemo(a), relatorioDemo(b));
});

test("demo simula os dois ramos da condição", () => {
  const demo = executarDemo();
  assert.equal(demo.simulacao.passosSimulados, 14);
  assert.equal(demo.simulacao.passosPulados, 2);
  assert.ok(
    demo.simulacaoConversa.trace.some(
      (e) => e.descricao.includes("app de conversa") && e.status === "simulado",
    ),
  );
  assert.deepEqual(demo.tagTrabalho, [
    "preparar-editor",
    "silenciar-avisos",
    "comecar-o-dia",
  ]);
});

test("grafico é determinístico e bate com assets/grafico.svg", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes("comecar-o-dia"));
  const gravado = readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8");
  assert.equal(svg, gravado);
});

test("exemplo/biblioteca.json simula igual à demo", () => {
  const dados = JSON.parse(
    readFileSync(new URL("../exemplo/biblioteca.json", import.meta.url), "utf8"),
  );
  const biblioteca = bibliotecaDeJson(dados);
  const r = simular(biblioteca, "comecar-o-dia", { projeto: "ara685", modo: "foco" });
  assert.deepEqual(r, executarDemo().simulacao);
});
