// listarAvisos(): consulta mensagens privadas e gerais com JWT.
// lerAviso(): registra leitura individual no backend.
// Origem: requisitar/mensagemErro em services/api; sem serviço de push.

import { requisitar, mensagemErro } from './api';

export type Aviso = {
  id: number; titulo: string; mensagem: string;
  criado_em: string; viagem_id: number | null; lido: boolean;
};

export async function listarAvisos(token: string): Promise<Aviso[]> {
  const resposta = await requisitar('/auth/me/avisos', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
  return resposta.json() as Promise<Aviso[]>;
}

export async function lerAviso(token: string, id: number): Promise<void> {
  const resposta = await requisitar(`/auth/me/avisos/${id}/ler`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` },
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
}
