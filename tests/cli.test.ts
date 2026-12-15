import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const RAIZ = new URL("..", import.meta.url).pathname;

function rodar(...args: string[]): string {
  return execFileSync("./bin/ara685", args, { cwd: RAIZ, encoding: "utf8" });
}

test("--version e help", () => {
  assert.equal(rodar("--version").trim(), "ara685 1.0.0");
  assert.match(rodar("help"), /Macros Universais/);
});

test("demo imprime o trace dry-run", () => {
  const saida = rodar("demo");
  assert.match(saida, /dry-run, nada é executado/);
  assert.match(saida, /comecar-o-dia/);
  assert.match(saida, /Total estimado: 6,76 s/);
});

test("demo --json é JSON válido", () => {
  const dados = JSON.parse(rodar("demo", "--json"));
  assert.equal(dados.ok, true);
  assert.equal(dados.simulacao.macro, "comecar-o-dia");
});

test("simular no exemplo com --param", () => {
  const saida = rodar(
    "simular", "exemplo/biblioteca.json",
    "--macro", "comecar-o-dia",
    "--param", "projeto=ara685", "--param", "modo=foco",
  );
  assert.match(saida, /digitar "ara685\/notas-de-hoje\.md"/);
  assert.match(saida, /14 passos simulados, 2 pulados/);
});

test("validar e buscar no exemplo", () => {
  assert.match(rodar("validar", "exemplo/biblioteca.json"), /Validação: ok/);
  assert.match(
    rodar("buscar", "exemplo/biblioteca.json", "--tag", "trabalho"),
    /preparar-editor/,
  );
});

test("grafico imprime SVG", () => {
  assert.match(rodar("grafico"), /^<svg /);
});

test("comando desconhecido falha", () => {
  assert.throws(() => rodar("voar"));
});
