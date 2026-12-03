// validarCadastro: verifica os campos antes de chamar a API.

// cpfValido(): verifica os dígitos verificadores antes do envio.
export function cpfValido(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const valores = cpf.split('').map(Number);
  for (let indice = 9; indice <= 10; indice += 1) {
    const peso = indice + 1;
    const resto = valores.slice(0, indice).reduce((soma, digito, i) => soma + digito * (peso - i), 0);
    const verificador = (resto * 10) % 11;
    if ((verificador === 10 ? 0 : verificador) !== valores[indice]) return false;
  }
  return true;
}

export function validarCadastro(dados: {
  nome: string; email: string; cpf: string; matricula: string;
  senha: string; confirmacaoSenha: string; apenasDocumento: boolean;
}) {
  if (!dados.email.trim() || !dados.senha) return 'Informe e-mail e senha.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) return 'E-mail inválido.';
  if (!dados.apenasDocumento) {
    if (dados.nome.trim().length < 3 || !dados.matricula.trim() || !/^\d{11}$/.test(dados.cpf)) {
      return 'Informe nome completo, matrícula acadêmica e CPF com 11 dígitos.';
    }
    if (!cpfValido(dados.cpf)) return 'Informe um CPF válido.';
    if (dados.senha.length < 8) return 'Use pelo menos 8 caracteres na senha.';
    if (dados.senha !== dados.confirmacaoSenha) return 'As senhas não conferem.';
  }
  if (new TextEncoder().encode(dados.senha).byteLength > 72) {
    return 'A senha deve ter no máximo 72 bytes.';
  }
  return null;
}
