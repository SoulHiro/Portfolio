import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/schemas/contact";
import {
  criarLimitador,
  mesmaOrigem,
  pareceTexto,
  rapidoDemais,
} from "./regras";

describe("pareceTexto", () => {
  it("recusa o padrão dos robôs: só números ou uma palavra aleatória", () => {
    expect(pareceTexto("4121000783")).toBe(false);
    expect(pareceTexto("BpTzPvcZSMhiYBviBlP")).toBe(false);
  });

  it("aceita frases curtas, com acento e em outros alfabetos", () => {
    expect(pareceTexto("Olá, orçamento?")).toBe(true);
    expect(pareceTexto("Let's talk")).toBe(true);
    expect(pareceTexto("Привет, есть проект")).toBe(true);
  });
});

describe("contactSchema", () => {
  const valido = {
    subject: "Proposta de trabalho",
    email: "ana@exemplo.com",
    message: "Oi, tenho uma vaga para você.",
  };

  it("aceita uma mensagem normal", () => {
    expect(contactSchema.safeParse(valido).success).toBe(true);
  });

  it("recusa o envio real de robô de 14/12/2026", () => {
    const r = contactSchema.safeParse({
      ...valido,
      subject: "BpTzPvcZSMhiYBviBlP",
      message: "4121000783",
    });
    expect(r.error?.issues[0]?.message).toBe("messageWords");
  });

  it("limita o tamanho dos campos", () => {
    const longo = "palavra ".repeat(600);
    expect(contactSchema.safeParse({ ...valido, message: longo }).success).toBe(
      false,
    );
    expect(contactSchema.safeParse({ ...valido, subject: longo }).success).toBe(
      false,
    );
  });
});

describe("rapidoDemais", () => {
  it("exige um número de pelo menos 4 segundos", () => {
    expect(rapidoDemais(3999)).toBe(true);
    expect(rapidoDemais(undefined)).toBe(true);
    expect(rapidoDemais("9999")).toBe(true);
    expect(rapidoDemais(Number.NaN)).toBe(true);
    expect(rapidoDemais(4000)).toBe(false);
  });
});

describe("mesmaOrigem", () => {
  it("aceita só a própria página", () => {
    expect(mesmaOrigem("https://victormts.dev", "victormts.dev")).toBe(true);
    expect(mesmaOrigem("http://localhost:3000", "localhost:3000")).toBe(true);
    expect(mesmaOrigem("https://outro.com", "victormts.dev")).toBe(false);
    expect(mesmaOrigem(null, "victormts.dev")).toBe(false);
    expect(mesmaOrigem("null", "victormts.dev")).toBe(false);
  });
});

describe("criarLimitador", () => {
  it("bloqueia depois do máximo e libera quando a janela acaba", () => {
    const excedeu = criarLimitador({ max: 2, janelaMs: 1000 });
    expect(excedeu("ip", 0)).toBe(false);
    expect(excedeu("ip", 10)).toBe(false);
    expect(excedeu("ip", 20)).toBe(true);
    expect(excedeu("outro", 20)).toBe(false);
    expect(excedeu("ip", 1001)).toBe(false);
  });
});
