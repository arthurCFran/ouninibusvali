// consultarViagens(): exibe horários e vagas livres.
// reservar/cancelar(): executam as operações de agenda do estudante.
// consultarGrade(): obtém a grade municipal em modo somente leitura.
// enviarExcecao(): anexa documento em viagem fora da grade.
// serviços do motorista: consultam passageiros e controlam início/fim da viagem.

// Importações principais: ./api, ../types/transporte.
import { requisitar, mensagemErro } from './api';
import type { Grade, Parada, Passageiro, Posicao, Reserva, SolicitacaoExtra, Viagem } from '../types/transporte';

async function json<T>(token: string, caminho: string, method = 'GET', dados?: object): Promise<T> {
  const res = await requisitar(caminho, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(dados ? { 'Content-Type': 'application/json' } : {}) },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  });
  if (!res.ok) throw new Error(await mensagemErro(res));
  return res.json() as Promise<T>;
}

export const consultarViagens = (token: string, data?: string) =>
  json<Viagem[]>(token, `/transportes/viagens${data ? `?data=${encodeURIComponent(data)}` : ''}`);
export const consultarGrade = (token: string) => json<Grade>(token, '/alunos/me/grade');
export const consultarReservas = (token: string) => json<Reserva[]>(token, '/alunos/me/reservas');
// reservar(): registra no backend o ponto escolhido pelo aluno, definido pela prefeitura.
export const reservar = (token: string, viagem_id: number, parada_id: number) =>
  json<{ id: number; mensagem: string }>(token, '/alunos/me/reservas', 'POST', { viagem_id, parada_id });
export const cancelar = (token: string, reserva_id: number) =>
  json<{ mensagem: string }>(token, `/alunos/me/reservas/${reserva_id}`, 'DELETE');
export const consultarExcecoes = (token: string) =>
  json<SolicitacaoExtra[]>(token, '/alunos/me/solicitacoes-extras');

export async function enviarExcecao(token: string, viagem_id: number, motivo: string, documento: ArrayBuffer): Promise<SolicitacaoExtra> {
  const caminho = `/alunos/me/solicitacoes-extras?viagem_id=${viagem_id}&motivo=${encodeURIComponent(motivo)}`;
  const resposta = await requisitar(caminho, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/pdf' },
    body: documento,
  });
  if (!resposta.ok) throw new Error(await mensagemErro(resposta));
  return resposta.json() as Promise<SolicitacaoExtra>;
}

export const consultarPosicao = (token: string, viagem_id: number) =>
  json<Posicao>(token, `/transportes/viagens/${viagem_id}/posicao`);
export const minhasViagensMotorista = (token: string) =>
  json<Viagem[]>(token, '/motorista/me/viagens');
export const listarPassageiros = (token: string, viagem_id: number) =>
  json<Passageiro[]>(token, `/motorista/viagens/${viagem_id}/passageiros`);
export const mudarStatusViagem = (token: string, viagem_id: number, status: 'em_andamento' | 'concluida') =>
  json<{ status: string }>(token, `/motorista/viagens/${viagem_id}/status`, 'PATCH', { status });
export const enviarPosicao = (token: string, viagem_id: number, latitude: number, longitude: number) =>
  json<{ mensagem: string }>(token, `/motorista/viagens/${viagem_id}/posicao`, 'PUT', { latitude, longitude });


// consultarParadas(): lista itinerário; registrarEmbarque(): confirma presença durante viagem.
export const consultarParadas = (token: string, rota_id: number) =>
  json<Parada[]>(token, `/transportes/rotas/${rota_id}/paradas`);
export const registrarEmbarque = (token: string, viagem_id: number, reserva_id: number, embarcou: boolean) =>
  json<{ reserva_id: number; embarcou: boolean }>(token, `/motorista/viagens/${viagem_id}/embarques/${reserva_id}`, 'PATCH', { embarcou });

// sinalizarChegada/Embarque(): estudante atualiza o progresso sem obter GPS.
export const sinalizarChegada = (token: string, reservaId: number) =>
  json<Reserva>(token, `/alunos/me/reservas/${reservaId}/chegada`, 'POST');
export const sinalizarEmbarque = (token: string, reservaId: number) =>
  json<Reserva>(token, `/alunos/me/reservas/${reservaId}/embarque`, 'POST');
