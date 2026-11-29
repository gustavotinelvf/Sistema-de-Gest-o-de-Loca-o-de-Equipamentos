export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

// ==================================================
// CNPJ
// ==================================================

export function formatarCnpj(valor: string): string {
  return somenteDigitos(valor)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

export function validarCnpj(valor: string): boolean {
  const formatoValido =
    /^\d{14}$/.test(valor) || /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(valor);

  if (!formatoValido) {
    return false;
  }

  const cnpj = somenteDigitos(valor);

  if (/^(\d)\1{13}$/.test(cnpj)) {
    return false;
  }

  const calcularDigito = (numeros: string, pesos: number[]): number => {
    const soma = pesos.reduce(
      (total, peso, indice) => total + Number(numeros[indice]) * peso,
      0,
    );

    const resto = soma % 11;

    return resto < 2 ? 0 : 11 - resto;
  };

  const primeiro = calcularDigito(cnpj, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

  const segundo = calcularDigito(cnpj, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

  return primeiro === Number(cnpj[12]) && segundo === Number(cnpj[13]);
}

// ==================================================
// CPF
// ==================================================

export function formatarCpf(valor: string): string {
  return somenteDigitos(valor)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

// ==================================================
// CEP
// ==================================================

export function formatarCep(valor: string): string {
  return somenteDigitos(valor)
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, "$1-$2");
}

// ==================================================
// TELEFONE
// ==================================================

export function formatarTelefone(valor: string): string {
  const digitos = somenteDigitos(valor).slice(0, 11);

  if (digitos.length === 0) {
    return "";
  }

  if (digitos.length <= 2) {
    return `(${digitos}`;
  }

  const ddd = digitos.slice(0, 2);

  const numero = digitos.slice(2);

  const tamanhoPrefixo = digitos.length > 10 ? 5 : 4;

  if (numero.length <= tamanhoPrefixo) {
    return `(${ddd}) ${numero}`;
  }

  return (
    `(${ddd}) ${numero.slice(0, tamanhoPrefixo)}` +
    `-${numero.slice(tamanhoPrefixo)}`
  );
}

export function normalizarOpcional(valor: string): string | null {
  const normalizado = valor.trim();

  return normalizado || null;
}
