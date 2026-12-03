import { describe, expect, it } from "vitest";
import {
  aliquotaParaTexto,
  despesaRecorrenteParaGerar,
  impostoEstimado,
  limitesDoMes,
  proximaOcorrencia,
  type Recorrencia,
  resumoDoMes,
  somarMeses,
  textoParaAliquota,
  ultimosMeses,
  valorEmReais,
} from "./despesas-regras";

const mensal = (
  dia: number,
  extra: Partial<Recorrencia> = {},
): Recorrencia => ({
  frequencia: "mensal",
  dia,
  mes: null,
  inicio: "2026-01-01",
  fim: null,
  pausada: false,
  ...extra,
});

describe("meses", () => {
  it("soma e subtrai meses atravessando o ano", () => {
    expect(somarMeses("2026-12", 1)).toBe("2027-01");
    expect(somarMeses("2026-01", -1)).toBe("2025-12");
    expect(somarMeses("2026-03", -14)).toBe("2025-01");
  });

  it("lista os últimos 12 meses em ordem", () => {
    const m = ultimosMeses("2026-12", 12);
    expect(m).toHaveLength(12);
    expect(m[0]).toBe("2026-01");
    expect(m[11]).toBe("2026-12");
  });

  it("acha o último dia do mês, inclusive em fevereiro", () => {
    expect(limitesDoMes("2026-02")).toEqual({
      inicio: "2026-02-01",
      fim: "2026-02-28",
    });
    expect(limitesDoMes("2028-02").fim).toBe("2028-02-29");
  });
});

describe("recorrências", () => {
  it("mensal: usa o mês atual se o dia ainda não passou, senão o próximo", () => {
    expect(proximaOcorrencia("2026-12-02", mensal(10))).toEqual({
      competencia: "2026-12",
      vencimento: "2026-12-10",
    });
    expect(proximaOcorrencia("2026-12-15", mensal(10))).toEqual({
      competencia: "2027-01",
      vencimento: "2027-01-10",
    });
  });

  it("dia 31 vira o último dia do mês", () => {
    expect(proximaOcorrencia("2027-02-01", mensal(31)).vencimento).toBe(
      "2027-02-28",
    );
  });

  it("anual: cai no mês certo deste ano ou do próximo", () => {
    const anual = mensal(5, { frequencia: "anual", mes: 3 });
    expect(proximaOcorrencia("2026-12-02", anual)).toEqual({
      competencia: "2027-03",
      vencimento: "2027-03-05",
    });
    expect(proximaOcorrencia("2026-02-20", anual).vencimento).toBe(
      "2026-03-05",
    );
  });

  it("só lança dentro dos 7 dias de antecedência", () => {
    expect(despesaRecorrenteParaGerar("2026-12-02", mensal(20))).toBeNull();
    expect(despesaRecorrenteParaGerar("2026-12-13", mensal(20))).toEqual({
      competencia: "2026-12",
      vencimento: "2026-12-20",
    });
  });

  it("respeita pausa, início e fim", () => {
    expect(
      despesaRecorrenteParaGerar("2026-12-08", mensal(10, { pausada: true })),
    ).toBeNull();
    expect(
      despesaRecorrenteParaGerar(
        "2026-12-08",
        mensal(10, { inicio: "2027-01-01" }),
      ),
    ).toBeNull();
    expect(
      despesaRecorrenteParaGerar(
        "2026-12-08",
        mensal(10, { fim: "2026-11-30" }),
      ),
    ).toBeNull();
  });
});

describe("valores e imposto", () => {
  it("em dólar vale o valor em reais informado", () => {
    expect(valorEmReais(1000, "BRL", null)).toBe(1000);
    expect(valorEmReais(2000, "USD", 11_500)).toBe(11_500);
    expect(valorEmReais(2000, "USD", null)).toBeNull();
  });

  it("estima o imposto pela alíquota", () => {
    expect(impostoEstimado(60_000, 600)).toBe(3_600);
    expect(impostoEstimado(60_000, null)).toBeNull();
    expect(impostoEstimado(33_333, 600)).toBe(2_000);
  });

  it("converte a alíquota de e para texto", () => {
    expect(aliquotaParaTexto(600)).toBe("6,00");
    expect(textoParaAliquota("6")).toBe(600);
    expect(textoParaAliquota("15,5%")).toBe(1550);
    expect(textoParaAliquota("")).toBeNull();
    expect(textoParaAliquota("abc")).toBeNaN();
    expect(textoParaAliquota("80")).toBeNaN();
  });
});

describe("líquido do mês", () => {
  it("desconta despesas e o imposto estimado", () => {
    expect(
      resumoDoMes({
        recebido: 600_00,
        despesas: 150_00,
        impostoReal: null,
        aliquotaCentesimos: 600,
      }),
    ).toEqual({
      recebido: 600_00,
      despesas: 150_00,
      imposto: 36_00,
      impostoOrigem: "estimado",
      liquido: 414_00,
    });
  });

  it("o DAS lançado substitui a estimativa", () => {
    const r = resumoDoMes({
      recebido: 600_00,
      despesas: 0,
      impostoReal: 40_00,
      aliquotaCentesimos: 600,
    });
    expect(r.imposto).toBe(40_00);
    expect(r.impostoOrigem).toBe("real");
    expect(r.liquido).toBe(560_00);
  });

  it("sem alíquota, não inventa imposto", () => {
    const r = resumoDoMes({
      recebido: 100_00,
      despesas: 20_00,
      impostoReal: null,
      aliquotaCentesimos: null,
    });
    expect(r.impostoOrigem).toBe("sem_aliquota");
    expect(r.liquido).toBe(80_00);
  });

  it("pode dar negativo", () => {
    expect(
      resumoDoMes({
        recebido: 0,
        despesas: 50_00,
        impostoReal: null,
        aliquotaCentesimos: 600,
      }).liquido,
    ).toBe(-50_00);
  });
});
