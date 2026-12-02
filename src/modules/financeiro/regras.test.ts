import { describe, expect, it } from "vitest";
import {
  descricaoParaCliente,
  dividirEntradaEntrega,
  inteiroPorExtensoPt,
  mensalidadeParaGerar,
  momentoRegua,
  nomeCompetencia,
  proximaMensalidade,
  statusCobranca,
  valorPorExtenso,
  vencimentoDaCompetencia,
} from "./regras";

describe("momentoRegua", () => {
  it("lembra 7 e 1 dia antes e avisa no dia", () => {
    expect(momentoRegua(7)).toBe("lembrete");
    expect(momentoRegua(1)).toBe("lembrete");
    expect(momentoRegua(0)).toBe("hoje");
  });
  it("fica quieto nos outros dias antes", () => {
    for (const d of [30, 8, 6, 5, 2]) expect(momentoRegua(d)).toBeNull();
  });
  it("cobra 1, 7 e 15 dias depois e a cada 15 dias", () => {
    for (const d of [-1, -7, -15, -30, -45])
      expect(momentoRegua(d)).toBe("atraso");
    for (const d of [-2, -8, -14, -16, -29]) expect(momentoRegua(d)).toBeNull();
  });
});

describe("statusCobranca", () => {
  const base = { pagoEm: null, canceladaEm: null, vencimento: "2027-03-10" };
  it("paga e cancelada vencem as datas", () => {
    expect(
      statusCobranca({ ...base, pagoEm: "2027-03-01" }, "2027-04-01"),
    ).toBe("paga");
    expect(
      statusCobranca({ ...base, canceladaEm: new Date() }, "2027-04-01"),
    ).toBe("cancelada");
  });
  it("vencida ontem está atrasada; vence hoje ainda não", () => {
    expect(statusCobranca(base, "2027-03-11")).toBe("atrasada");
    expect(statusCobranca(base, "2027-03-10")).toBe("a_vencer");
  });
  it("sem vencimento espera a entrega", () => {
    expect(statusCobranca({ ...base, vencimento: null }, "2027-03-11")).toBe(
      "aguardando",
    );
  });
});

describe("dividirEntradaEntrega", () => {
  it("50/50 e soma sempre igual ao total", () => {
    expect(dividirEntradaEntrega(150_000, 50)).toEqual({
      entrada: 75_000,
      entrega: 75_000,
    });
    const r = dividirEntradaEntrega(100_001, 30);
    expect(r.entrada + r.entrega).toBe(100_001);
  });
  it("limita o percentual entre 0 e 100", () => {
    expect(dividirEntradaEntrega(1000, 150)).toEqual({
      entrada: 1000,
      entrega: 0,
    });
    expect(dividirEntradaEntrega(1000, -5)).toEqual({
      entrada: 0,
      entrega: 1000,
    });
  });
});

describe("mensalidades", () => {
  it("dia 31 em fevereiro vira o último dia", () => {
    expect(vencimentoDaCompetencia("2027-02", 31)).toBe("2027-02-28");
    expect(vencimentoDaCompetencia("2028-02", 30)).toBe("2028-02-29");
  });
  it("próxima mensalidade: este mês ou o próximo, virando o ano", () => {
    expect(proximaMensalidade("2027-03-05", 10)).toEqual({
      competencia: "2027-03",
      vencimento: "2027-03-10",
    });
    expect(proximaMensalidade("2027-12-20", 10)).toEqual({
      competencia: "2028-01",
      vencimento: "2028-01-10",
    });
  });
  it("gera só dentro dos 7 dias de antecedência", () => {
    expect(mensalidadeParaGerar("2027-03-02", 10, null)).toBeNull();
    expect(mensalidadeParaGerar("2027-03-03", 10, null)?.vencimento).toBe(
      "2027-03-10",
    );
  });
  it("não cobra mensalidade que vence antes ou no dia da entrega", () => {
    expect(mensalidadeParaGerar("2027-03-05", 10, "2027-03-10")).toBeNull();
    expect(
      mensalidadeParaGerar("2027-03-05", 10, "2027-03-01")?.competencia,
    ).toBe("2027-03");
  });
  it("nome da competência", () => {
    expect(nomeCompetencia("2027-03")).toBe("março de 2027");
    expect(nomeCompetencia("2027-03", true)).toBe("March 2027");
  });
});

describe("por extenso", () => {
  it("inteiros em português", () => {
    expect(inteiroPorExtensoPt(1)).toBe("um");
    expect(inteiroPorExtensoPt(100)).toBe("cem");
    expect(inteiroPorExtensoPt(101)).toBe("cento e um");
    expect(inteiroPorExtensoPt(1000)).toBe("mil");
    expect(inteiroPorExtensoPt(1200)).toBe("mil e duzentos");
    expect(inteiroPorExtensoPt(1050)).toBe("mil e cinquenta");
    expect(inteiroPorExtensoPt(1250)).toBe("mil duzentos e cinquenta");
    expect(inteiroPorExtensoPt(21_345)).toBe(
      "vinte e um mil trezentos e quarenta e cinco",
    );
    expect(inteiroPorExtensoPt(2_000_000)).toBe("dois milhões");
  });
  it("valores em reais", () => {
    expect(valorPorExtenso(120_050, "BRL")).toBe(
      "mil e duzentos reais e cinquenta centavos",
    );
    expect(valorPorExtenso(100, "BRL")).toBe("um real");
    expect(valorPorExtenso(1, "BRL")).toBe("um centavo");
    expect(valorPorExtenso(15_000, "BRL")).toBe("cento e cinquenta reais");
    expect(valorPorExtenso(100_000_000, "BRL")).toBe("um milhão de reais");
  });
  it("valores em dólar", () => {
    expect(valorPorExtenso(120_050, "USD")).toBe(
      "one thousand two hundred dollars and fifty cents",
    );
    expect(valorPorExtenso(2_500, "USD")).toBe("twenty-five dollars");
    expect(valorPorExtenso(100, "USD")).toBe("one dollar");
  });
});

describe("descricaoParaCliente", () => {
  it("traduz as descrições automáticas e mantém as escritas à mão", () => {
    expect(
      descricaoParaCliente(
        { tipo: "entrada", descricao: "Entrada (50%)", competencia: null },
        true,
      ),
    ).toBe("Down payment (50%)");
    expect(
      descricaoParaCliente(
        {
          tipo: "mensalidade",
          descricao: "Mensalidade de março de 2027",
          competencia: "2027-03",
        },
        true,
      ),
    ).toBe("Monthly maintenance — March 2027");
    expect(
      descricaoParaCliente(
        { tipo: "avulsa", descricao: "Logo extra", competencia: null },
        true,
      ),
    ).toBe("Logo extra");
    expect(
      descricaoParaCliente(
        { tipo: "entrada", descricao: "Entrada (50%)", competencia: null },
        false,
      ),
    ).toBe("Entrada (50%)");
  });
});
