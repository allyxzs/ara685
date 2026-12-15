// servidor.ts — HTTP local do ARA 685, só em 127.0.0.1:6850.
// Serve a pianola e a API JSON de simulação. Nenhuma rota executa
// passo algum: simular aqui é sempre dry-run sobre a biblioteca
// enviada no corpo (ou a da demo).

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import {
  bibliotecaDeJson,
  buscar,
  buscarPorTag,
  estatisticas,
  simular,
  validarBiblioteca,
  ErroMacro,
} from "./macros.ts";
import type { Biblioteca } from "./macros.ts";

export const PORTA_PADRAO = 6850;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroMacro("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroMacro("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null) {
    throw new ErroMacro("corpo precisa ser um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

function parametrosDe(dados: Record<string, unknown>): Record<string, string> {
  const bruto = dados.parametros ?? {};
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    throw new ErroMacro('"parametros" precisa ser um objeto de textos');
  }
  const parametros: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(bruto)) {
    parametros[chave] = String(valor);
  }
  return parametros;
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const html = paginaHtml();
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, { ok: true, agente: "ara685", porta: PORTA_PADRAO });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, { ok: true, ...demo });
      }
      if (caminho === "/api/simular" || caminho === "/api/validar" || caminho === "/api/buscar") {
        if (req.method !== "POST") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const dados = await lerJson(req);
        const biblioteca: Biblioteca =
          dados.biblioteca === undefined
            ? demo.biblioteca
            : bibliotecaDeJson(dados.biblioteca);
        if (caminho === "/api/validar") {
          return responderJson(res, 200, {
            ok: true,
            validacao: validarBiblioteca(biblioteca),
            estatisticas: estatisticas(biblioteca),
          });
        }
        if (caminho === "/api/buscar") {
          const achadas =
            typeof dados.tag === "string"
              ? buscarPorTag(biblioteca, dados.tag)
              : buscar(biblioteca, String(dados.termo ?? ""));
          return responderJson(res, 200, {
            ok: true,
            macros: achadas.map((m) => m.nome),
          });
        }
        const nome = dados.macro;
        if (typeof nome !== "string" || nome === "") {
          throw new ErroMacro('informe "macro": o nome da macro a simular');
        }
        return responderJson(res, 200, {
          ok: true,
          simulacao: simular(biblioteca, nome, parametrosDe(dados)),
        });
      }
      return responderJson(res, 404, { ok: false, erro: "rota não encontrada" });
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "erro inesperado";
      return responderJson(res, erro instanceof ErroMacro ? 400 : 500, {
        ok: false,
        erro: mensagem,
      });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 685 · Macros Universais em http://127.0.0.1:${porta}/ (só nesta máquina)`);
  });
  return servidor;
}
