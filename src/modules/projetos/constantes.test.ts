import { describe, expect, it } from "vitest";
import {
  destinosPermitidos,
  etapasPuladas,
  etapasVisitadas,
  previsaoEntrega,
  tempoPorEtapa,
} from "./constantes";
import { infoPrazo, textoParaCentavos } from "./formatar";

const lista = (s: Set<string>) => [...s].sort();

describe("destinosPermitidos", () => {
  it("da proposta pode pular briefing e design, mas não desenvolvimento", () => {
    const d = destinosPermitidos("proposta", null);
    expect(d.has("briefing")).toBe(true);
    expect(d.has("design")).toBe(true);
    expect(d.has("desenvolvimento")).toBe(true);
    expect(d.has("revisao")).toBe(false);
    expect(d.has("manutencao")).toBe(false);
  });

  it("do design só avança para desenvolvimento (não pula para revisão)", () => {
    const d = destinosPermitidos("design", null);
    expect(d.has("desenvolvimento")).toBe(true);
    expect(d.has("revisao")).toBe(false);
    expect(d.has("publicado")).toBe(false);
  });

  it("volta para qualquer etapa anterior", () => {
    const d = destinosPermitidos("revisao", null);
    for (const e of ["proposta", "briefing", "design", "desenvolvimento"]) {
      expect(d.has(e as never)).toBe(true);
    }
  });

  it("manutenção só depois de publicado", () => {
    expect(destinosPermitidos("revisao", null).has("manutencao")).toBe(false);
    expect(destinosPermitidos("publicado", null).has("manutencao")).toBe(true);
  });

  it("pausado retoma na etapa em que estava ou antes, nunca depois", () => {
    const d = destinosPermitidos("pausado", "desenvolvimento");
    expect(d.has("desenvolvimento")).toBe(true);
    expect(d.has("design")).toBe(true);
    expect(d.has("revisao")).toBe(false);
    expect(d.has("cancelado")).toBe(true);
  });

  it("cancelado sem etapa anterior conhecida retoma só na proposta", () => {
    expect(lista(destinosPermitidos("cancelado", null))).toEqual(["proposta"]);
  });
});

describe("etapasPuladas", () => {
  it("lista as opcionais que ficaram para trás", () => {
    expect(etapasPuladas("proposta", "desenvolvimento")).toEqual([
      "briefing",
      "design",
    ]);
    expect(etapasPuladas("design", "desenvolvimento")).toEqual([]);
    expect(etapasPuladas("revisao", "design")).toEqual([]);
  });
});

describe("etapasVisitadas", () => {
  it("lê a linha do tempo, inclusive com '(pulou ...)'", () => {
    const v = etapasVisitadas(
      [
        "Projeto criado em Proposta",
        "Proposta → Desenvolvimento (pulou Briefing e Design)",
      ],
      "desenvolvimento",
    );
    expect(v.sort()).toEqual(["desenvolvimento", "proposta"]);
  });
});

describe("textoParaCentavos", () => {
  it.each([
    ["1.200", 120000],
    ["1.200,50", 120050],
    ["1,200.50", 120050],
    ["R$ 2.400,00", 240000],
    ["150", 15000],
    ["99,9", 9990],
  ])("%s → %i centavos", (texto, centavos) => {
    expect(textoParaCentavos(texto)).toBe(centavos);
  });

  it("vazio vira null e absurdo vira inválido", () => {
    expect(textoParaCentavos("")).toBeNull();
    expect(textoParaCentavos("999999999")).toBe("invalido");
  });
});

describe("infoPrazo", () => {
  it("atrasado, hoje e faltando", () => {
    expect(infoPrazo("2026-12-01", "2026-12-03")).toMatchObject({
      texto: "atrasado 2 dias",
      tom: "atrasado",
    });
    expect(infoPrazo("2026-12-03", "2026-12-03")).toMatchObject({
      texto: "vence hoje",
      tom: "perto",
    });
    expect(infoPrazo("2026-12-04", "2026-12-03")).toMatchObject({
      texto: "falta 1 dia",
      tom: "perto",
    });
    expect(infoPrazo("2026-12-20", "2026-12-03")).toMatchObject({ tom: "ok" });
    expect(infoPrazo(null)).toBeNull();
  });
});

describe("tempoPorEtapa e previsaoEntrega", () => {
  const d = (s: string) => new Date(`${s}T12:00:00Z`);
  const eventos = [
    {
      tipo: "etapa",
      texto: "Projeto criado em Proposta",
      criadoEm: d("2026-11-01"),
    },
    {
      tipo: "etapa",
      texto: "Proposta → Design (pulou Briefing)",
      criadoEm: d("2026-11-04"),
    },
    { tipo: "nota", texto: "qualquer coisa", criadoEm: d("2026-11-05") },
    {
      tipo: "etapa",
      texto: "Design → Desenvolvimento",
      criadoEm: d("2026-11-10"),
    },
  ];

  it("soma os dias de cada etapa e conta a atual até agora", () => {
    const t = tempoPorEtapa(eventos, d("2026-11-15"));
    expect(t.proposta).toBe(3);
    expect(t.design).toBe(6);
    expect(t.desenvolvimento).toBe(5);
    expect(t.briefing).toBeUndefined();
  });

  it("voltar de etapa soma os períodos", () => {
    const t = tempoPorEtapa(
      [
        ...eventos,
        {
          tipo: "etapa",
          texto: "Desenvolvimento → Design",
          criadoEm: d("2026-11-12"),
        },
        {
          tipo: "etapa",
          texto: "Design → Desenvolvimento",
          criadoEm: d("2026-11-13"),
        },
      ],
      d("2026-11-15"),
    );
    expect(t.design).toBe(7);
    expect(t.desenvolvimento).toBe(4);
  });

  it("previsão: o que falta da etapa atual + as próximas", () => {
    const plano = {
      proposta: 7,
      briefing: 5,
      design: 7,
      desenvolvimento: 14,
      revisao: 5,
    };
    const p = previsaoEntrega(
      "desenvolvimento",
      plano,
      4,
      ["proposta", "design", "desenvolvimento"],
      d("2026-11-15"),
    );
    // 10 dias restantes de desenvolvimento + 5 de revisão
    expect(p?.toISOString().slice(0, 10)).toBe("2026-11-30");
  });
});
