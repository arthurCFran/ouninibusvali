// autenticar: faz login e valida o formato da resposta.
// consultarUsuario: consulta o estado atualizado do cadastro.
// Importações principais: ./api, ../types/usuario.
import { requisitar, mensagemErro } from './api';
import { sessaoValida, usuarioValido } from '../types/usuario';

export async function autenticar(email: string, senha: string) {
  const resposta = await requisitar('/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase(), senha }),
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
  const dados: unknown = await resposta.json();
  if (!sessaoValida(dados)) throw new Error('Não foi possível entrar agora. Tente novamente.');
  return dados;
}

export async function consultarUsuario(token: string) {
  const resposta = await requisitar('/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (resposta.status === 401 || resposta.status === 403) {
    throw new Error('SESSAO_EXPIRADA');
  }
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
  const dados: unknown = await resposta.json();
  if (!usuarioValido(dados)) throw new Error('Não foi possível carregar sua conta. Tente novamente.');
  return dados;
}
