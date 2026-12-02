import { describe, expect, it } from "vitest";
import { diasUteisEntre, somarDiasUteis } from "@/modules/financeiro/regras";
import { formatarDocumento, validarDocumento } from "./documentos";
import { TEXTO_ADITIVO, TEXTO_CONTRATO } from "./modelo";
import {
  camposFaltando,
  type DadosContrato,
  paraBlocos,
  preencher,
  resolverCondicionais,
} from "./render";

const ctx = { numero: 7, ano: 2026, data: "2026-12-02" };

const completo: DadosContrato = {
  tipoPessoa: "pf",
  contratanteNome: "Maria Souza",
  contratanteDocumento: "52998224725",
  contratanteEndereco: "Rua A, 10, Centro, São Paulo/SP, 01000-000",
  contratanteEmail: "maria@exemplo.com",
  contratanteWhatsapp: "5511999990000",
  contratadaRazaoSocial: "Empresa Exemplo Ltda",
  contratadaCnpj: "11222333000181",
  contratadaEndereco: "Av. B, 20, São Paulo/SP",
  contratadaRepresentante: "Victor M. Santos",
  contratadaEmail: "contato@victormts.dev",
  contratadaWhatsapp: "5511988887777",
  contratadaChavePix: "11.222.333/0001-81",
  contratadaCidade: "São Paulo/SP",
  projetoNome: "Site da Maria",
  projetoTipo: "site",
  escopo: "Página inicial\nFormulário de contato",
  prazoDias: "20",
  moeda: "BRL",
  valorCentavos: "300000",
  entradaPct: "50",
  mensalidadeCentavos: "",
};

describe("documentos", () => {
  it("valida CPF e CNPJ pelos dígitos", () => {
    expect(validarDocumento("529.982.247-25")).toBe(true);
    expect(validarDocumento("529.982.247-24")).toBe(false);
    expect(validarDocumento("11.222.333/0001-81")).toBe(true);
    expect(validarDocumento("11.222.333/0001-82")).toBe(false);
    expect(validarDocumento("111.111.111-11")).toBe(false);
    expect(validarDocumento("52998224725", "cnpj")).toBe(false);
  });
  it("formata", () => {
    expect(formatarDocumento("52998224725")).toBe("529.982.247-25");
    expect(formatarDocumento("11222333000181")).toBe("11.222.333/0001-81");
  });
});

describe("dias úteis", () => {
  it("pula o fim de semana", () => {
    // 04/12/2026 é sexta
    expect(somarDiasUteis("2026-12-04", 1)).toBe("2026-12-07");
    expect(somarDiasUteis("2026-12-02", 3)).toBe("2026-12-07");
    expect(diasUteisEntre("2026-12-04", "2026-12-11")).toBe(5);
  });
});

describe("condicionais", () => {
  it("mostra só o trecho do tipo de pessoa e da mensalidade", () => {
    const t =
      "A\n[[se pj]]\nEMPRESA\n[[fim]]\n[[se pf]]\nPESSOA\n[[fim]]\n[[se mensalidade]]\nMENSAL\n[[fim]]\n[[se sem mensalidade]]\nHOSPEDAGEM\n[[fim]]\nB";
    const r = resolverCondicionais(t, { tipoPessoa: "pf" });
    expect(r).toContain("PESSOA");
    expect(r).not.toContain("EMPRESA");
    expect(r).toContain("HOSPEDAGEM");
    expect(r).not.toContain("MENSAL\n");
    expect(
      resolverCondicionais(t, {
        tipoPessoa: "pj",
        mensalidadeCentavos: "15000",
      }),
    ).toContain("MENSAL");
  });
});

describe("contrato completo", () => {
  it("preenche tudo sem sobrar campo", () => {
    const r = preencher(TEXTO_CONTRATO, completo, ctx);
    expect(r.faltando).toEqual([]);
    expect(r.texto).toContain("Contrato nº 2026/0007");
    expect(r.texto.replace(/\s+/g, " ")).toContain(
      "R$ 3.000,00 (três mil reais)",
    );
    expect(r.texto).toContain("529.982.247-25");
    expect(r.texto).toContain("- Página inicial");
    expect(r.texto).toContain("HOSPEDAGEM");
    expect(r.texto).not.toContain("MANUTENÇÃO MENSAL");
    expect(r.texto).not.toContain("[[");
  });

  it("com mensalidade, a cláusula 4 vira manutenção", () => {
    const r = preencher(
      TEXTO_CONTRATO,
      { ...completo, mensalidadeCentavos: "15000", mensalidadeDia: "10" },
      ctx,
    );
    expect(r.faltando).toEqual([]);
    expect(r.texto).toContain("MANUTENÇÃO MENSAL");
    expect(r.texto.replace(/\s+/g, " ")).toContain(
      "R$ 150,00 (cento e cinquenta reais)",
    );
  });

  it("diz o que falta e quem pode preencher", () => {
    const r = preencher(
      TEXTO_CONTRATO,
      { ...completo, contratanteDocumento: "", contratadaChavePix: "" },
      ctx,
    );
    const f = camposFaltando(r.faltando);
    expect(f.doCliente).toEqual(["contratanteDocumento"]);
    expect(f.seus).toEqual(["contratadaChavePix"]);
  });

  it("dado digitado não vira marcação", () => {
    const r = preencher(
      "Nome: {{contratante.nome}}",
      { contratanteNome: "**João** {{x}}" },
      ctx,
    );
    expect(r.texto).toBe("Nome: João x");
  });

  it("aditivo preenche com os dados do contrato pai", () => {
    const r = preencher(
      TEXTO_ADITIVO,
      { ...completo, aditivoItens: "Página de blog" },
      { ...ctx, numeroPai: 3, anoPai: 2026, aditivoNumero: 1 },
    );
    expect(r.faltando).toEqual([]);
    expect(r.texto).toContain("ADITIVO Nº 1 AO CONTRATO Nº 2026/0003");
  });
});

describe("blocos", () => {
  it("separa títulos, itens e negrito, e marca campo faltando", () => {
    const b = paraBlocos(
      "## Título\n\nTexto **forte** e {{contratante.nome}}\n- item 1\n- item 2",
    );
    expect(b.map((x) => x.tipo)).toEqual([
      "titulo",
      "paragrafo",
      "item",
      "item",
    ]);
    expect(b[1].trechos).toEqual([
      { texto: "Texto ", negrito: false },
      { texto: "forte", negrito: true },
      { texto: " e ", negrito: false },
      { texto: "contratante.nome", negrito: false, faltando: true },
    ]);
  });
});
