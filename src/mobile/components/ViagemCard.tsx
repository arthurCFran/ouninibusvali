// ViagemCard: exibe ofertas, reservas ativas e cancelamentos no mesmo layout.
// MedidorVagas/Etiqueta/BotaoAcao vêm de Interface.tsx.
// onPercurso abre o percurso interno; onReservar/cancelar são passados pelo hook.
// Importações principais: ../types/transporte, ../styles/design, ./Interface, ../utils/dataMunicipal.
import { Text, View } from 'react-native';
import type { Viagem } from '../types/transporte';
import { cores, ui } from '../styles/design';
import { BotaoAcao, Cartao, Etiqueta, MedidorVagas } from './Interface';
import { horaMunicipal } from '../utils/dataMunicipal';

export function dataViagem(data: string) {
  return new Date(data).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
}

export function ViagemCard({ viagem, reservada = false, emOperacao = false, gradeValida = true,
  excecao, embarcouEm, canceladaPeloAluno = false, ocupado = false,
  onReservar, onCancelar, onExcecao, onPercurso }: {
  viagem: Viagem; reservada?: boolean; emOperacao?: boolean; gradeValida?: boolean;
  excecao?: string; embarcouEm?: string | null; canceladaPeloAluno?: boolean;
  ocupado?: boolean; onReservar?: () => void; onCancelar?: () => void;
  onExcecao?: () => void; onPercurso?: () => void;
}) {
  const livre = viagem.vagas_disponiveis > 0;
  const agendada = viagem.status === 'agendada';
  const podeReservar = viagem.pode_reservar && livre;
  return <Cartao destaque={reservada}>
    <View style={ui.linha}><Text style={ui.legenda}>{canceladaPeloAluno ? 'HISTÓRICO DE CANCELAMENTO' : reservada ? 'SUA VAGA' : 'PRÓXIMA SAÍDA'}</Text>
      <Etiqueta texto={canceladaPeloAluno ? 'VOCÊ CANCELOU' : viagem.status === 'cancelada' ? 'CANCELADA' : reservada ? 'CONFIRMADO' : viagem.status === 'concluida' ? 'FINALIZADA' : !livre ? 'LOTADO' : 'DISPONÍVEL'}
        tom={canceladaPeloAluno || viagem.status === 'cancelada' ? 'vermelho' : reservada ? 'verde' : !livre ? 'vermelho' : 'amarelo'}/></View>
    <Text style={[ui.valor, { fontSize: 19, marginTop: 13, letterSpacing: -0.25 }]}>{viagem.rota_nome}</Text>
    {viagem.status === 'cancelada' && <Text style={[ui.subtitulo,{color:cores.vermelho}]}>
      Viagem cancelada: {viagem.motivo_cancelamento || 'Consulte os avisos da prefeitura.'}</Text>}
    <Text style={ui.subtitulo}>{viagem.origem} → {viagem.destino}</Text>
    <View style={[ui.linha, { marginTop: 12 }]}><Text style={{ color: cores.amarelo, fontSize: 28, fontWeight: '900', letterSpacing: -0.7 }}>
      {horaMunicipal(viagem.partida)}
    </Text><Text style={ui.pequeno}>{dataViagem(viagem.partida)}</Text></View>
    <MedidorVagas ocupacao={viagem.ocupacao} capacidade={viagem.capacidade}/>
    <Text style={[ui.pequeno, { marginTop: 12 }]}>Turno: {viagem.turno==='matutino'?'Matutino':viagem.turno==='noturno'?'Noturno':'Ainda não definido'} · Motorista: {viagem.motorista_nome} · Veículo: {viagem.placa}</Text>
    {onPercurso && <BotaoAcao tipo="secundario" titulo="Ver percurso e paradas" onPress={onPercurso}/>}
    {reservada && embarcouEm && <Text style={[ui.pequeno, { color: cores.verde, marginTop: 9 }]}>✓ Embarque registrado pelo motorista</Text>}
    {reservada && onCancelar && agendada && <BotaoAcao tipo="perigo" titulo="Cancelar reserva" onPress={onCancelar} desabilitado={ocupado}/>}
    {!reservada && onReservar && viagem.turno && podeReservar && (gradeValida || excecao === 'aprovado') &&
      <BotaoAcao titulo="Confirmar vaga" onPress={onReservar} desabilitado={ocupado}/>}
    {!reservada && !viagem.turno && <Text style={ui.pequeno}>A prefeitura precisa definir o turno da viagem.</Text>}
    {!reservada && onExcecao && viagem.turno && podeReservar && !gradeValida && excecao !== 'aprovado' &&
      (excecao === 'pendente' ? <Text style={[ui.pequeno, { marginTop: 12 }]}>Solicitação extraordinária em análise.</Text> :
        <BotaoAcao tipo="secundario" titulo="Solicitar viagem extraordinária" onPress={onExcecao} desabilitado={ocupado}/>)}
    {!reservada && (!livre || !viagem.pode_reservar) &&
      <Text style={[ui.pequeno, { marginTop: 11 }]}>Reserva indisponível: viagem encerrada, lotação ou prazo inferior a 12h.</Text>}
    {emOperacao && <Text style={[ui.pequeno, { marginTop: 8, color: cores.verde }]}>Ônibus em percurso</Text>}
  </Cartao>;
}
