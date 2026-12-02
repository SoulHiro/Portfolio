// CPF e CNPJ: validação pelos dígitos verificadores e formatação. Sem dependências: roda no navegador também.

export function soDigitos(v: string): string {
  return v.replace(/\D/g, "");
}

function cpfValido(d: string): boolean {
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++)
      soma += Number(base[i]) * (pesoInicial - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return (
    dv(d.slice(0, 9), 10) === Number(d[9]) &&
    dv(d.slice(0, 10), 11) === Number(d[10])
  );
}

function cnpjValido(d: string): boolean {
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (base: string) => {
    const pesos =
      base.length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((s, p, i) => s + Number(base[i]) * p, 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return (
    dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13])
  );
}

export type TipoDocumento = "cpf" | "cnpj";

export function validarDocumento(v: string, tipo?: TipoDocumento): boolean {
  const d = soDigitos(v);
  if (tipo === "cpf") return cpfValido(d);
  if (tipo === "cnpj") return cnpjValido(d);
  return cpfValido(d) || cnpjValido(d);
}

// "12345678909" → "123.456.789-09"; "11222333000181" → "11.222.333/0001-81"
export function formatarDocumento(v: string): string {
  const d = soDigitos(v);
  if (d.length === 11)
    return d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  if (d.length === 14)
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  return v.trim();
}
