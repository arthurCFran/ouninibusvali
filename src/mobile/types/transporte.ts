// Viagem, Reserva e SolicitacaoExtra: contratos da API de transporte.
export type Viagem = {
  id: number; rota_id: number; onibus_id: number; motorista_id: number | null;
  rota_nome: string; origem: string; destino: string;
  latitude_origem: number | null; longitude_origem: number | null;
  latitude_destino: number | null; longitude_destino: number | null;
  placa: string; motorista_nome: string; partida: string; turno: 'matutino' | 'noturno' | null; capacidade: number;
  ocupacao: number; vagas_disponiveis: number; status: 'agendada' | 'em_andamento' | 'concluida' | 'cancelada';
  motivo_cancelamento?: string | null; cancelada_em?: string | null;
  minha_reserva: boolean; pode_reservar: boolean;
};
export type Reserva = {
  reserva_id: number; criada_em: string; parada_id: number | null; parada_nome: string; horario_coleta: string | null;
  chegou_ponto_em: string | null; embarque_sinalizado_em: string | null;
  embarcou_em: string | null;
  faltou_em?: string | null; cancelada_em?: string | null; viagem: Viagem;
};
export type GradeItem = { dia_semana: number; turno: 'matutino' | 'noturno' };
export type Grade = { dias_semana: number[]; dias_turnos: GradeItem[]; aviso?: string };
export type SolicitacaoExtra = { id: number; aluno_id: number; viagem_id: number; motivo: string; status: string; criada_em: string };
export type Posicao = { latitude: number | null; longitude: number | null; atualizada_em: string | null };
export type Passageiro = { id: number; reserva_id: number; nome: string; bairro: string; matricula_academica: string | null; parada_nome: string; horario_coleta: string | null; chegou_ponto_em: string | null; embarque_sinalizado_em: string | null; embarcou_em: string | null; faltou_em?: string | null };
export type Parada = { id: number; rota_id: number; ordem: number; nome: string; bairro: string | null; minutos_apos_partida: number; latitude: number | null; longitude: number | null };
