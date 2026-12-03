// cadastrarAluno: registra estudante com matrícula acadêmica.
// enviarComprovante: envia o PDF autenticado em bytes.
// Importações principais: ./api.
import { requisitar, mensagemErro } from './api';

export type DadosCadastroAluno = {
  nome: string; email: string; cpf: string; matricula: string; senha: string; bairro?: string;
};

export async function cadastrarAluno(dados: DadosCadastroAluno) {
  const resposta = await requisitar('/alunos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) {
    if (resposta.status === 409) throw new Error('CADASTRO_EXISTENTE');
    throw new Error(await mensagemErro(resposta));
  }
}

export async function enviarComprovante(token: string, conteudo: ArrayBuffer) {
  const resposta = await requisitar('/alunos/me/comprovante', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/pdf' },
    body: conteudo,
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
}
