// requisitar: executa chamadas HTTPS com limite de tempo.
// mensagemErro: converte erros da API em mensagens legíveis.
// Importações principais: ../../../config, expo/fetch.
import { fetch as expoFetch } from 'expo/fetch';
import { API_URL, TIMEOUT_API } from '../../../config';

export type RespostaAPI = Awaited<ReturnType<typeof expoFetch>>;
export type OpcoesRequisicao = NonNullable<Parameters<typeof expoFetch>[1]>;

export async function requisitar(caminho: string, opcoes: OpcoesRequisicao = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_API);
  try {
    return await expoFetch(`${API_URL}${caminho}`, { ...opcoes, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function mensagemErro(resposta: RespostaAPI): Promise<string> {
  const dados: unknown = await resposta.json().catch(() => null);
  if (dados && typeof dados === 'object') {
    const detalhe = (dados as Record<string, unknown>).detail;
    if (typeof detalhe === 'string') return detalhe;
  }
  switch (resposta.status) {
    case 401: return 'E-mail ou senha incorretos.';
    case 403: return 'Você não tem permissão para executar esta operação.';
    case 404: return 'O registro solicitado não foi encontrado.';
    case 405: return 'Esta ação não está disponível no momento.';
    case 409: return 'E-mail, CPF ou matrícula acadêmica já cadastrado.';
    case 413: return 'O PDF deve ter no máximo 5 MB.';
    case 422: return 'Confira o nome, e-mail, CPF, matrícula e senha informados.';
    default: return 'Não foi possível concluir a solicitação. Tente novamente.';
  }
}
