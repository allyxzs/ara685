import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET /api/health responde ok, agente e porta", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, agente: "ara685", porta: 6850 });
});

test("GET / serve a pianola com a fita", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /ARA 685 · Macros Universais/);
  assert.match(html, /fita/);
  assert.match(html, /comecar-o-dia/);
});

test("GET /api/demo traz biblioteca e simulação", async () => {
  const r = await fetch(`${base}/api/demo`);
  const dados = (await r.json()) as any;
  assert.equal(dados.ok, true);
  assert.equal(dados.simulacao.dryRun, true);
  assert.equal(dados.biblioteca.macros.length, 4);
});

test("POST /api/simular simula com parâmetros e condição", async () => {
  const r = await fetch(`${base}/api/simular`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      macro: "comecar-o-dia",
      parametros: { projeto: "ara685", modo: "conversa" },
    }),
  });
  assert.equal(r.status, 200);
  const dados = (await r.json()) as any;
  assert.ok(
    dados.simulacao.trace.some((e: any) => e.descricao.includes("app de conversa")),
  );
});

test("POST /api/simular com biblioteca própria e ciclo vira 400", async () => {
  const r = await fetch(`${base}/api/simular`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      biblioteca: { macros: [{ nome: "a", passos: [{ tipo: "macro", macro: "a" }] }] },
      macro: "a",
    }),
  });
  assert.equal(r.status, 400);
  const dados = (await r.json()) as any;
  assert.match(dados.erro, /ciclo/);
});

test("POST /api/validar e /api/buscar respondem", async () => {
  const v = await fetch(`${base}/api/validar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  const validacao = (await v.json()) as any;
  assert.equal(validacao.validacao.ok, true);
  assert.equal(validacao.estatisticas.totalMacros, 4);

  const b = await fetch(`${base}/api/buscar`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tag: "rotina" }),
  });
  const busca = (await b.json()) as any;
  assert.deepEqual(busca.macros, ["comecar-o-dia", "encerrar-o-dia"]);
});

test("rota desconhecida é 404 e método errado é 405", async () => {
  assert.equal((await fetch(`${base}/nada`)).status, 404);
  assert.equal((await fetch(`${base}/api/simular`)).status, 405);
});
