// ReservationsSection: separa vagas ativas do histórico, incluindo cancelamentos do aluno.
// Importações principais: ../../components/Interface, ../../components/ProgressoViagem, ../../components/ViagemCard, ../../styles/design.
import { Alert, Text, View } from 'react-native';
import { BotaoAcao } from '../../components/Interface';
import { Etiqueta, Vazio } from '../../components/Interface';
import { ProgressoViagem } from '../../components/ProgressoViagem';
import { ViagemCard } from '../../components/ViagemCard';
import { ui } from '../../styles/design';
import type { Reserva, Viagem } from '../../types/transporte';

export function ReservationsSection({ reservas, ocupado, cancelar, percurso, procurarSubstituta }: {
  reservas: Reserva[]; ocupado: boolean; cancelar: (id: number) => void;
  percurso: (v: Viagem) => void;
  procurarSubstituta: (v: Viagem) => void;
}) {
  // Reservas canceladas pelo aluno permanecem no histórico, mas não ocupam vaga.
  const ativas = reservas.filter(r => !r.cancelada_em && r.viagem.status !== 'concluida' && r.viagem.status !== 'cancelada');
  const historico = reservas.filter(r => !!r.cancelada_em || r.viagem.status === 'concluida' || r.viagem.status === 'cancelada');
  // apresentarReserva(): reutiliza o cartão visual sem duplicar regras de negócio.
  function apresentarReserva(r: Reserva) {
    return <View key={r.reserva_id}>
      <ViagemCard viagem={r.viagem} embarcouEm={r.embarcou_em} reservada={!r.cancelada_em} canceladaPeloAluno={!!r.cancelada_em} ocupado={ocupado}
        onPercurso={!r.cancelada_em ? () => percurso(r.viagem) : undefined}
        onCancelar={!r.cancelada_em ? () => Alert.alert('Cancelar reserva?', 'Essa vaga será liberada para outro aluno.', [
          {text:'Voltar',style:'cancel'},
          {text:'Cancelar vaga',style:'destructive',onPress:()=>cancelar(r.reserva_id)},
        ]) : undefined}/>
      {r.cancelada_em && <><Text style={ui.pequeno}>Reserva cancelada em {new Date(r.cancelada_em).toLocaleString('pt-BR', {timeZone:'America/Sao_Paulo'})}.</Text>
        {r.viagem.status === 'agendada' && <BotaoAcao tipo="secundario" titulo="Procurar nova vaga" onPress={() => procurarSubstituta(r.viagem)}/>}</>}
      <Text style={[ui.pequeno,{marginTop:5}]}>Ponto escolhido: {r.parada_nome} {r.horario_coleta
        ? ` · previsto ${new Date(r.horario_coleta).toLocaleTimeString('pt-BR',{
          hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}` : ''}</Text>
      {r.viagem.status === 'cancelada' && <>
        <Text style={[ui.pequeno,{color:'#f87171'}]}>Cancelada: {r.viagem.motivo_cancelamento || 'Consulte os avisos da prefeitura.'}</Text>
        <BotaoAcao tipo="secundario" titulo="Procurar viagem substituta" onPress={() => procurarSubstituta(r.viagem)} />
      </>}
      {r.faltou_em && <Etiqueta texto="AUSÊNCIA REGISTRADA" tom="vermelho"/>}
      {!r.cancelada_em && <ProgressoViagem reserva={r}/>}
    </View>;
  }
  return <>
    <Text style={ui.legenda}>MEUS AGENDAMENTOS</Text><Text style={[ui.titulo,{marginTop:8}]}>Reservas</Text>
    <Text style={ui.subtitulo}>Vagas atuais e histórico de embarques, faltas e cancelamentos.</Text>
    {reservas.length === 0 && <Vazio titulo="Nenhuma reserva" detalhe="Acesse o calendário e confirme sua primeira vaga."/>}
    {ativas.length > 0 && <Text style={[ui.secao,{marginTop:20}]}>Próximas e em andamento</Text>}
    {ativas.map(apresentarReserva)}
    {historico.length > 0 && <Text style={[ui.secao,{marginTop:20}]}>Histórico</Text>}
    {historico.map(apresentarReserva)}
    {reservas.some(r => r.embarcou_em) && <Etiqueta texto="Embarque registrado pelo motorista" tom="verde"/>}
  </>;
}
