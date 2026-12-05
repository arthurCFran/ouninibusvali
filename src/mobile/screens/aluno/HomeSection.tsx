// HomeSection: cartão de próxima viagem e resumos da área do aluno.
// Origem: ViagemCard/Interface (componentes); useAlunoTransporte (hook de dados).
import { Pressable, Text, View } from 'react-native';
import { cores, ui } from '../../styles/design';
import { BotaoAcao, Cartao, Etiqueta, MedidorVagas, Vazio } from '../../components/Interface';
import { ViagemCard } from '../../components/ViagemCard';
import type { Viagem, Reserva, GradeItem } from '../../types/transporte';
import { diaSemanaMunicipal, horaMunicipal } from '../../utils/dataMunicipal';

export function HomeSection({ nome, viagens, reservas, ocupado, grade, excecoes,
  reservar, pedirExcecao, verPercurso, abrirCalendario, abrirReservas }: {
  nome: string; viagens: Viagem[]; reservas: Reserva[]; ocupado: boolean;
  grade: GradeItem[]; excecoes: Array<{ viagem_id: number; status: string }>;
  reservar: (id: number) => void; pedirExcecao: (id: number) => void;
  verPercurso: (v: Viagem) => void; abrirCalendario: () => void; abrirReservas: () => void;
}) {
  const proximas = viagens.filter(v => v.status === 'agendada' || v.status === 'em_andamento').slice(0, 4);
  const destaque = proximas[0];
  return <>
    <Text style={ui.legenda}>ÁREA DO ESTUDANTE</Text>
    <Text style={[ui.titulo, { marginTop: 8 }]}>Olá, {nome.split(' ')[0]}!</Text>
    <Text style={ui.subtitulo}>Sua próxima viagem começa aqui.</Text>
    {destaque ? <View style={[ui.card, { backgroundColor: '#1A2A40', borderColor: '#355477', padding: 22 }]}>
      <View style={ui.linha}><Text style={{ color: cores.azul, fontWeight: '800', letterSpacing: 1, fontSize: 10 }}>PRÓXIMA VIAGEM</Text>
        <View style={{ backgroundColor: '#30445D', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={{ color: cores.cinzaClaro, fontWeight: '800', fontSize: 10 }}>{destaque.vagas_disponiveis} VAGAS</Text>
        </View></View>
      <Text style={{ color: cores.amarelo, fontWeight: '900', fontSize: 39, lineHeight: 47, marginTop: 12, letterSpacing: -1 }}>
        {horaMunicipal(destaque.partida)}</Text>
      <Text style={{ color: cores.texto, fontWeight: '800', fontSize: 18, lineHeight: 26 }}>{destaque.rota_nome}</Text>
      <Text style={{ color: cores.cinzaClaro, fontSize: 12, marginTop: 8 }}>
        {new Date(destaque.partida).toLocaleDateString('pt-BR',{day:'2-digit',month:'long',weekday:'long',timeZone:'America/Sao_Paulo'})}</Text>
      <Pressable accessibilityRole="button" onPress={() => verPercurso(destaque)} style={{
        backgroundColor: cores.amarelo, borderRadius: 12, minHeight: 46, padding: 12, alignItems:'center', justifyContent: 'center', marginTop: 19,
      }}>
        <Text style={{ color: '#17202E', fontWeight: '800', fontSize: 13 }}>Acompanhar percurso  ↗</Text>
      </Pressable>
    </View> : <Vazio titulo="Sem viagens programadas" detalhe="A prefeitura ainda não cadastrou próximas partidas."/>}
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
      <View style={[ui.card, { flex: 1, padding: 14 }]}><Text style={ui.legenda}>MINHAS VAGAS</Text>
        <Text style={{ color: cores.texto, fontSize: 30, fontWeight: '900', marginTop: 4 }}>{reservas.filter(r => !r.cancelada_em && (r.viagem.status === 'agendada' || r.viagem.status === 'em_andamento')).length}</Text>
        <Text style={ui.pequeno}>Reservas ativas</Text><BotaoAcao titulo="Ver reservas" tipo="secundario" onPress={abrirReservas}/></View>
      <View style={[ui.card, { flex: 1, padding: 14 }]}><Text style={ui.legenda}>CALENDÁRIO</Text>
        <Text style={{ color: cores.texto, fontSize: 30, fontWeight: '900', marginTop: 4 }}>{grade.length}</Text>
        <Text style={ui.pequeno}>Turnos autorizados</Text><BotaoAcao titulo="Ver dias" tipo="secundario" onPress={abrirCalendario}/></View>
    </View>
    <Text style={[ui.secao, { marginTop: 28 }]}>Próximas viagens</Text>
    {proximas.length === 0 && <Vazio titulo="Nenhuma viagem" detalhe="Volte mais tarde para consultar os horários."/>}
    {proximas.map(v => {
      const dia = diaSemanaMunicipal(v.partida);
      const reservada = reservas.some(r => !r.cancelada_em && r.viagem.id === v.id);
      return <ViagemCard key={v.id} viagem={v} reservada={reservada} ocupado={ocupado}
        gradeValida={grade.some(item => item.dia_semana === dia && item.turno === v.turno)} excecao={excecoes.find(e => e.viagem_id === v.id)?.status}
        onReservar={() => reservar(v.id)} onExcecao={() => pedirExcecao(v.id)} onPercurso={() => verPercurso(v)}/>;
    })}
  </>;
}
