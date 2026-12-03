// CalendarSection: agenda mensal do protótipo UX e reservas por data.
// CalendarioMensal vem de components; ViagemCard não acessa a API.
// Importações principais: ../../components/CalendarioMensal, ../../components/ViagemCard, ../../components/Interface, ../../styles/design.
import { Text } from 'react-native';
import { CalendarioMensal } from '../../components/CalendarioMensal';
import { ViagemCard } from '../../components/ViagemCard';
import { Vazio } from '../../components/Interface';
import { ui } from '../../styles/design';
import type { Reserva, Viagem, SolicitacaoExtra, GradeItem } from '../../types/transporte';

import { dataMunicipal, diaSemanaMunicipal } from '../../utils/dataMunicipal';

export function CalendarSection({ selecionada, selecionar, viagens, catalogo, reservas, grade, excecoes,
  ocupado, reservar, solicitar, percurso }: {
    selecionada: string; selecionar: (dia: string) => void; viagens: Viagem[]; catalogo: Viagem[];
    reservas: Reserva[]; grade: GradeItem[]; excecoes: SolicitacaoExtra[]; ocupado: boolean;
    reservar: (id: number) => void; solicitar: (id: number) => void; percurso: (v: Viagem) => void;
  }) {
  const dataReservada = reservas.filter(r => r.viagem.status !== 'cancelada')
    .map(r => dataMunicipal(r.viagem.partida));
  const datasViagem = catalogo.filter(v => v.status === 'agendada')
    .map(v => dataMunicipal(v.partida));
  return <>
    <Text style={ui.legenda}>AGENDA UNIVERSITÁRIA</Text>
    <Text style={[ui.titulo,{marginTop:8}]}>Calendário</Text>
    <Text style={ui.subtitulo}>Selecione o dia em que deseja utilizar o transporte.</Text>
    <CalendarioMensal selecionado={selecionada} selecionar={selecionar}
      datasViagens={datasViagem} datasReservadas={dataReservada}/>
    <Text style={[ui.secao, { marginTop: 24 }]}>Viagens de {new Date(`${selecionada}T12:00:00`).toLocaleDateString('pt-BR', { day:'2-digit',month:'long' })}</Text>
    {viagens.length === 0 && <Vazio titulo="Sem viagens neste dia" detalhe="Confira outra data ou aguarde a programação da prefeitura."/>}
    {viagens.map(v => {
      const dia = diaSemanaMunicipal(v.partida);
      return <ViagemCard key={v.id} viagem={v} ocupado={ocupado}
        reservada={reservas.some(r => r.viagem.id === v.id)} gradeValida={grade.some(item => item.dia_semana === dia && item.turno === v.turno)}
        excecao={excecoes.find(e => e.viagem_id === v.id)?.status}
        onReservar={() => reservar(v.id)} onExcecao={() => solicitar(v.id)} onPercurso={() => percurso(v)}/>;
    })}
  </>;
}
