// useAlunoTransporte: administra viagens, reservas, grade e exceções sem UI.

// Importações principais: ../services/transporteService, ../types/transporte, react, react-native.
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import {
  cancelar, consultarExcecoes, consultarGrade, consultarReservas,
  consultarViagens, enviarExcecao, reservar,
} from '../services/transporteService';
import type { Grade, Reserva, SolicitacaoExtra, Viagem } from '../types/transporte';

export function useAlunoTransporte(token: string) {
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [catalogo, setCatalogo] = useState<Viagem[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [grade, setGrade] = useState<Grade>({ dias_semana: [], dias_turnos: [] });
  const [excecoes, setExcecoes] = useState<SolicitacaoExtra[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [data, setData] = useState<string | undefined>(undefined);

  const atualizar = useCallback(async (dia?: string) => {
    setCarregando(true);
    try {
      const [todas, r, g, e] = await Promise.all([
        consultarViagens(token), consultarReservas(token), consultarGrade(token), consultarExcecoes(token),
      ]);
      const selecionadas = dia ? await consultarViagens(token, dia) : todas;
      setCatalogo(todas); setViagens(selecionadas); setReservas(r); setGrade(g); setExcecoes(e);
    } catch (erro) { Alert.alert('Erro na consulta', erro instanceof Error ? erro.message : 'Tente novamente.'); }
    finally { setCarregando(false); }
  }, [token]);

  useEffect(() => { void atualizar(data); }, [atualizar, data]);

  async function executar(acao: () => Promise<unknown>, mensagem: string): Promise<boolean> {
    if (ocupado) return false;
    setOcupado(true);
    try { await acao(); Alert.alert('OUninibusvali', mensagem); await atualizar(data); return true; }
    catch (erro) { Alert.alert('Operação não realizada', erro instanceof Error ? erro.message : 'Tente novamente.'); return false; }
    finally { setOcupado(false); }
  }

  return {
    viagens, catalogo, reservas, grade, excecoes, carregando, ocupado, data, setData,
    atualizar: () => atualizar(data),
    reservar: (id: number, ponto: number) => executar(() => reservar(token, id, ponto), 'Reserva confirmada para o ponto escolhido.'),
    cancelar: (id: number) => executar(() => cancelar(token, id), 'Reserva cancelada.'),
    enviarExcecao: (id: number, motivo: string, arquivo: ArrayBuffer) =>
      executar(() => enviarExcecao(token, id, motivo, arquivo), 'Pedido enviado para avaliação da prefeitura.'),
  };
}
