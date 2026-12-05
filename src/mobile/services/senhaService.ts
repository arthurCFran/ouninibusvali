// alterarSenha(): atualiza mediante senha atual e invalida as sessões anteriores.
// recuperarSenha(): usa o código temporário emitido pela prefeitura.
// Origem: requisitar/mensagemErro de services/api (Expo Fetch).

import { requisitar, mensagemErro } from './api';

async function executar(caminho: string, dados: object, token?: string): Promise<void> {
  const resposta = await requisitar(caminho, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
}
export const alterarSenha = (token: string, senhaAtual: string, novaSenha: string) =>
  executar('/auth/alterar-senha', { senha_atual: senhaAtual, nova_senha: novaSenha }, token);

export const recuperarSenha = (email: string, codigo: string, novaSenha: string) =>
  executar('/auth/recuperar-senha', { email, codigo, nova_senha: novaSenha });
