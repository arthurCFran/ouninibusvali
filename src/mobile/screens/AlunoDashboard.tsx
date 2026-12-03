// AlunoDashboard: orquestra as áreas Início, Calendário, Reservas, Percurso e Perfil.
// Origem de dados: useAlunoTransporte (hook); origem dos componentes: screens/aluno.
// Não contém fetch nem SQL: as chamadas à API ficam em services/transporteService.

import { useState } from 'react';
import { Alert, ScrollView, TextInput, Text, View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { Avisos } from '../components/Avisos';
import { Cabecalho, BotaoAcao, Cartao, NavegacaoAluno, type AbaAluno } from '../components/Interface';
import { toISO } from '../components/CalendarioMensal';
import { dataMunicipal } from '../utils/dataMunicipal';
import { useAlunoTransporte } from '../hooks/useAlunoTransporte';
import { selecionarArquivoPdf } from '../services/pdfService';
import { cores, ui } from '../styles/design';
import { HomeSection } from './aluno/HomeSection';
import { CalendarSection } from './aluno/CalendarSection';
import { ReservationsSection } from './aluno/ReservationsSection';
import { RouteSection } from './aluno/RouteSection';
import { ProfileSection } from './aluno/ProfileSection';
import { ReservaModal } from './aluno/ReservaModal';
import type { Viagem } from '../types/transporte';
import type { Usuario } from '../types/usuario';

export function AlunoDashboard({ usuario, token, onAtualizarStatus, onSair }: {
  usuario: Usuario; token: string; onAtualizarStatus: () => Promise<void>; onSair: () => void;
}) {
  const transporte = useAlunoTransporte(token);
  const [aba, setAba] = useState<AbaAluno>('inicio');
  const [mostrarAvisos, setMostrarAvisos] = useState(false);
  const [selecionada, setSelecionada] = useState<string>(() => toISO(new Date()));
  const [percursoSelecionado, setPercursoSelecionado] = useState<Viagem | null>(null);
  const [pedidoId, setPedidoId] = useState<number | null>(null);
  const [viagemReserva, setViagemReserva] = useState<Viagem | null>(null);
  const [motivo, setMotivo] = useState('');
  const [enviandoPdf, setEnviandoPdf] = useState(false);

  // navegar(): mantém a data ativa e abre o percurso escolhido pelo estudante.
  function navegar(destino: AbaAluno) {
    setMostrarAvisos(false);
    setAba(destino);
    if (destino === 'calendario') transporte.setData(selecionada);
    else if (destino === 'inicio') transporte.setData(undefined);
  }

  // procurarSubstituta(): volta ao calendário no dia da viagem cancelada.
  // A reserva substituta exige nova seleção do ponto e respeita as 12 horas.
  function procurarSubstituta(viagem: Viagem) {
    const dia = dataMunicipal(viagem.partida);
    setSelecionada(dia);
    transporte.setData(dia);
    setAba('calendario');
  }

  function abrirPercurso(viagem: Viagem) {
    setPercursoSelecionado(viagem);
    setAba('percurso');
  }

  // pedirExcecao(): anexa o documento selecionado e limpa o modal após sucesso.
  async function pedirExcecao() {
    if (pedidoId === null || enviandoPdf) return;
    if (motivo.trim().length < 10) {
      Alert.alert('Justificativa', 'Descreva o motivo em pelo menos 10 caracteres.'); return;
    }
    setEnviandoPdf(true);
    try {
      const pdf = await selecionarArquivoPdf();
      if (!pdf) return;
      const concluido = await transporte.enviarExcecao(pedidoId, motivo.trim(), pdf.conteudo);
      if (concluido) { setPedidoId(null); setMotivo(''); }
    } catch (error) {
      Alert.alert('Falha ao enviar', error instanceof Error ? error.message : 'Tente novamente.');
    } finally { setEnviandoPdf(false); }
  }

  return <View style={ui.pagina}>
    <StatusBar style="light"/>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={ui.conteudo} keyboardShouldPersistTaps="handled">
      <Cabecalho subtitulo="Seu caminho para a universidade"/>
      {transporte.carregando && <View style={{ flexDirection:'row',alignItems:'center',gap:8,marginBottom:10 }}>
        <ActivityIndicator color={cores.amarelo} size="small"/><Text style={ui.pequeno}>Sincronizando dados...</Text>
      </View>}
      {mostrarAvisos && <>
        <BotaoAcao titulo="← Voltar ao início" tipo="secundario" onPress={() => setMostrarAvisos(false)}/>
        <Avisos token={token}/>
      </>}
      {aba === 'inicio' && !mostrarAvisos && <BotaoAcao titulo="Avisos da prefeitura" tipo="secundario" onPress={() => setMostrarAvisos(true)}/>}
      {aba === 'inicio' && !mostrarAvisos && <HomeSection nome={usuario.nome} viagens={transporte.catalogo}
        reservas={transporte.reservas} ocupado={transporte.ocupado}
        grade={transporte.grade.dias_turnos} excecoes={transporte.excecoes}
        reservar={id => setViagemReserva(transporte.catalogo.find(v => v.id === id) ?? null)} pedirExcecao={setPedidoId}
        verPercurso={abrirPercurso} abrirCalendario={() => navegar('calendario')} abrirReservas={() => navegar('reservas')}/>}
      {aba === 'calendario' && <CalendarSection selecionada={selecionada}
        selecionar={data => { setSelecionada(data); transporte.setData(data); }}
        viagens={transporte.viagens} catalogo={transporte.catalogo} reservas={transporte.reservas}
        grade={transporte.grade.dias_turnos} excecoes={transporte.excecoes} ocupado={transporte.ocupado}
        reservar={id => setViagemReserva(transporte.catalogo.find(v => v.id === id) ?? null)} solicitar={setPedidoId} percurso={abrirPercurso}/>}
      {aba === 'reservas' && <ReservationsSection reservas={transporte.reservas} ocupado={transporte.ocupado}
        cancelar={id => void transporte.cancelar(id)} percurso={abrirPercurso} procurarSubstituta={procurarSubstituta}/>}
      {aba === 'percurso' && <RouteSection token={token} viagens={transporte.catalogo}
        viagemInicial={percursoSelecionado ?? transporte.reservas[0]?.viagem ?? null}/>}
      {aba === 'perfil' && !mostrarAvisos && <ProfileSection usuario={usuario} token={token} grade={transporte.grade}
        atualizar={onAtualizarStatus} sair={onSair}/>}
      {pedidoId !== null && <Cartao destaque>
        <Text style={ui.valor}>Viagem extraordinária #{pedidoId}</Text>
        <Text style={ui.subtitulo}>Anexe um PDF da faculdade que comprove a necessidade do transporte fora da sua grade.</Text>
        <TextInput style={[ui.entrada,{minHeight:96,textAlignVertical:'top'}]} multiline
          accessibilityLabel="Motivo da solicitação" placeholder="Ex.: banca de TCC agendada..."
          placeholderTextColor={cores.cinza} value={motivo} onChangeText={setMotivo}/>
        <BotaoAcao titulo={enviandoPdf ? 'Enviando...' : 'Escolher PDF e solicitar'}
          desabilitado={enviandoPdf || transporte.ocupado} onPress={() => void pedirExcecao()}/>
        <BotaoAcao titulo="Cancelar solicitação" tipo="secundario" onPress={() => setPedidoId(null)}/>
      </Cartao>}
    </ScrollView>
    <ReservaModal viagem={viagemReserva} token={token} ocupado={transporte.ocupado}
      onFechar={()=>setViagemReserva(null)}
      onConfirmar={ponto=>viagemReserva?transporte.reservar(viagemReserva.id,ponto):Promise.resolve(false)}/>
    <NavegacaoAluno atual={aba} selecionar={navegar}/>
  </View>;
}
