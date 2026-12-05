// apiGestao(): centraliza consultas e alterações administrativas autenticadas.
// abrirPdf(): consulta um comprovante PDF com token do agente.
// motivo_cancelamento: justificativa registrada pela prefeitura.
// cancelada_em: data do cancelamento retornada pela FastAPI.

import { requisitar, detalheHttp } from './api'

export type Funcionario = { id: number; nome: string; email: string; perfil: string; status: string; matricula_funcional: string; supervisor: boolean }
export type Rota = { id: number; nome: string; origem: string; destino: string; latitude_origem: number | null; longitude_origem: number | null; latitude_destino: number | null; longitude_destino: number | null }
export type Onibus = { id: number; placa: string; capacidade: number }
export type Viagem = {
  id: number;
  rota_id: number;
  onibus_id: number;
  motorista_id: number | null;
  rota_nome: string;
  origem: string;
  destino: string;
  placa: string;
  motorista_nome: string;
  partida: string;
  turno: 'matutino' | 'noturno' | null;
  capacidade: number;
  ocupacao: number;
  vagas_disponiveis: number;
  status: string;
  motivo_cancelamento: string | null;
  cancelada_em: string | null;
}
export type Extra = { id: number; aluno_id: number; aluno_nome?: string; rota_nome?: string; viagem_id: number; motivo: string; status: string; criada_em: string }
export type Indicadores = { alunos_pendentes: number; alunos_aprovados: number; motoristas: number; rotas: number; onibus: number; viagens_agendadas: number; reservas: number }

export async function apiGestao<T>(token: string, caminho: string, method = 'GET', dados?: object): Promise<T> {
  const resposta = await requisitar(caminho, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(dados ? { 'Content-Type': 'application/json' } : {}) },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  })
  if (!resposta.ok) throw new Error(await detalheHttp(resposta, 'Não foi possível concluir a operação. Confira os dados e tente novamente.'))
  return resposta.json() as Promise<T>
}

export async function abrirPdf(token: string, caminho: string): Promise<string> {
  const resposta = await requisitar(caminho, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
  if (!resposta.ok) throw new Error(await detalheHttp(resposta, 'Não foi possível abrir o comprovante.'))
  const arquivo = await resposta.blob()
  if (!arquivo.type.includes('application/pdf')) throw new Error('Documento inválido.')
  return URL.createObjectURL(arquivo)
}
