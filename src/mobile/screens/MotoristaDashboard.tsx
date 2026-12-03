// MotoristaDashboard: controle do percurso e lista de embarque por veículo.
// Origem de funções HTTP: services/transporteService (motorista e paradas).
// O percurso é controlado por etapas, sem GPS ou mapa nativo.
// registrarPresenca(): muda embarcou_em de uma reserva, sem excluir a vaga.

// Importações principais: ../components/Avisos, ../components/SegurancaConta, ../components/Interface, ../components/Itinerario.
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Avisos } from '../components/Avisos';
import { SegurancaConta } from '../components/SegurancaConta';
import { BotaoAcao, Cabecalho, Cartao, Etiqueta, MedidorVagas, Vazio } from '../components/Interface';
import { Itinerario } from '../components/Itinerario';
import { dataViagem } from '../components/ViagemCard';
import { consultarParadas, listarPassageiros, minhasViagensMotorista,
  mudarStatusViagem, registrarEmbarque } from '../services/transporteService';
import type { Passageiro, Parada, Viagem } from '../types/transporte';
import type { Usuario } from '../types/usuario';
import { cores, ui } from '../styles/design';

export function MotoristaDashboard({ usuario, token, onSair }: {
  usuario: Usuario; token: string; onSair: () => void;
}) {
  const [viagens, setViagens] = useState<Viagem[]>([]);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [passageiros, setPassageiros] = useState<Passageiro[]>([]);
  const [paradas, setParadas] = useState<Parada[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const viagemAtiva = viagens.find(v => v.id === selecionada) ?? null;

  // atualizar(): sincroniza as viagens atribuídas ao motorista autenticado.
  async function atualizar() {
    setCarregando(true);
    try {
      const dados = await minhasViagensMotorista(token);
      setViagens(dados);
      setSelecionada(prev => prev ?? dados.find(v => v.status === 'em_andamento')?.id ?? dados[0]?.id ?? null);
    } catch (e) { Alert.alert('Viagens', e instanceof Error ? e.message : 'Falha ao consultar viagens.'); }
    finally { setCarregando(false); }
  }
  useEffect(() => { void atualizar(); }, [token]);

  // consultarDetalhes(): carrega passageiros e paradas da viagem selecionada.
  async function consultarDetalhes() {
    if (!viagemAtiva) return;
    try {
      const [pessoas, pontos] = await Promise.all([
        listarPassageiros(token, viagemAtiva.id), consultarParadas(token, viagemAtiva.rota_id),
      ]);
      setPassageiros(pessoas); setParadas(pontos);
    } catch (e) { Alert.alert('Percurso', e instanceof Error ? e.message : 'Falha ao consultar.'); }
  }
  useEffect(() => {
    void consultarDetalhes();
    if (!viagemAtiva || viagemAtiva.status === 'concluida') return;
    // Atualiza sinais de chegada e embarque enquanto a tela está aberta.
    const timer = setInterval(() => { void consultarDetalhes(); }, 30000);
    return () => clearInterval(timer);
  }, [token, selecionada, viagemAtiva?.status]);

  // alterarViagem(): respeita sequência agendada -> em_andamento -> concluida.
  async function alterarViagem(status: 'em_andamento' | 'concluida') {
    if (!viagemAtiva || ocupado) return;
    setOcupado(true);
    try {
      await mudarStatusViagem(token, viagemAtiva.id, status);
      await atualizar();
    } catch (e) { Alert.alert('Viagem', e instanceof Error ? e.message : 'Operação recusada.'); }
    finally { setOcupado(false); }
  }

  // registrarPresenca(): atualiza um embarque na API e refaz a lista.
  async function registrarPresenca(reservaId: number, embarcou: boolean) {
    if (!viagemAtiva || ocupado) return;
    setOcupado(true);
    try {
      await registrarEmbarque(token, viagemAtiva.id, reservaId, embarcou);
      setPassageiros(await listarPassageiros(token, viagemAtiva.id));
    } catch (e) { Alert.alert('Embarque', e instanceof Error ? e.message : 'Não foi possível marcar.'); }
    finally { setOcupado(false); }
  }

  const embarcados = passageiros.filter(p => p.embarcou_em).length;
  return <View style={ui.pagina}>
    <StatusBar style="light"/>
    <ScrollView contentContainerStyle={ui.conteudo}>
      <Cabecalho subtitulo="Área do motorista"/>
      <Text style={ui.legenda}>BEM-VINDO DE VOLTA</Text>
      <Text style={[ui.titulo,{marginTop:7}]}>Olá, {usuario.nome.split(' ')[0]}!</Text>
      <Text style={ui.subtitulo}>Controle seu percurso e confira os passageiros da viagem.</Text>
      <View style={{flexDirection:'row',gap:10,marginTop:18}}>
        <View style={[ui.card,{flex:1,padding:14}]}><Text style={ui.legenda}>VIAGENS</Text>
          <Text style={{fontSize:27,color:cores.amarelo,fontWeight:'900'}}>{viagens.length}</Text><Text style={ui.pequeno}>Atribuídas</Text></View>
        <View style={[ui.card,{flex:1,padding:14}]}><Text style={ui.legenda}>EMBARQUES</Text>
          <Text style={{fontSize:27,color:cores.verde,fontWeight:'900'}}>{embarcados}</Text><Text style={ui.pequeno}>Registrados</Text></View>
      </View>
      <Avisos token={token}/>
      <BotaoAcao tipo="secundario" titulo={carregando ? 'Atualizando...' : 'Atualizar viagens'} desabilitado={carregando} onPress={() => void atualizar()}/>
      {viagens.length === 0 ? <Vazio titulo="Nenhuma viagem atribuída" detalhe="A prefeitura precisa vincular um veículo e uma viagem ao seu cadastro."/> : <>
        <Text style={[ui.secao,{marginTop:26}]}>Selecione a viagem</Text>
        <View style={{gap:8}}>{viagens.map(v => <Pressable key={v.id} onPress={() => {
          setSelecionada(v.id);
        }} style={[ui.card,{padding:13,marginTop:0,borderColor:selecionada===v.id?cores.amarelo:cores.borda}]}>
          <View style={ui.linha}><Text style={ui.valor}>{v.rota_nome}</Text>
            <Etiqueta texto={v.status==='agendada'?'AGENDADA':v.status==='em_andamento'?'EM ROTA':v.status==='cancelada'?'CANCELADA':'FINALIZADA'}
              tom={v.status==='em_andamento'?'verde':v.status==='cancelada'?'vermelho':'amarelo'}/></View>
          <Text style={ui.pequeno}>{dataViagem(v.partida)} · {v.placa}</Text></Pressable>)}</View>
      </>}
      {viagemAtiva && <>
        <Cartao destaque><Text style={ui.legenda}>VIAGEM SELECIONADA</Text>
          <Text style={[ui.valor,{fontSize:20,marginTop:8}]}>{viagemAtiva.rota_nome}</Text>
          <Text style={ui.subtitulo}>{viagemAtiva.origem} → {viagemAtiva.destino}</Text>
          <MedidorVagas ocupacao={viagemAtiva.ocupacao} capacidade={viagemAtiva.capacidade}/>
          <Itinerario origem={viagemAtiva.origem} destino={viagemAtiva.destino} paradas={paradas}
            concluido={viagemAtiva.status==='concluida'}/>
          <Text style={[ui.pequeno,{marginTop:10}]}>Etapas da viagem: aguardando partida → em rota → finalizada. Não é necessário GPS.</Text>
          {viagemAtiva.status==='agendada' && <BotaoAcao titulo="Iniciar viagem" desabilitado={ocupado}
            onPress={() => Alert.alert('Iniciar viagem?', 'A lista de passageiros já está disponível.', [
              {text:'Voltar',style:'cancel'}, {text:'Iniciar',onPress:()=>void alterarViagem('em_andamento')},
            ])}/>}
          {viagemAtiva.status==='em_andamento' && <>
            <BotaoAcao tipo="verde" titulo="Concluir viagem" desabilitado={ocupado}
              onPress={() => Alert.alert('Concluir viagem?', 'Esta ação encerrará os embarques e o percurso.', [
                {text:'Voltar',style:'cancel'}, {text:'Concluir',onPress:()=>void alterarViagem('concluida')},
              ])}/>
          </>}
        </Cartao>
        <Text style={[ui.secao,{marginTop:25}]}>Passageiros · {embarcados}/{passageiros.length} embarcados</Text>
        <BotaoAcao titulo="Atualizar lista de passageiros" tipo="secundario" onPress={() => void consultarDetalhes()}/>
        {passageiros.length===0 && <Vazio titulo="Sem reservas" detalhe="Não há estudantes reservados para esta viagem."/>}
        {passageiros.map(p => <View key={p.reserva_id} style={[ui.card,{flexDirection:'row',alignItems:'center',gap:10}]}>
          <View style={{flex:1}}><Text style={ui.valor}>{p.nome}</Text>
            <Text style={ui.pequeno}>Ponto: {p.parada_nome} · {p.horario_coleta ? new Date(p.horario_coleta).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'}) : 'horário não definido'}</Text>
            <Text style={ui.pequeno}>Matrícula: {p.matricula_academica || 'Não informada'}</Text>
            {p.chegou_ponto_em && <Text style={[ui.pequeno,{color:cores.amarelo}]}>● Aluno chegou ao ponto</Text>}
            {p.embarque_sinalizado_em && !p.embarcou_em && <Text style={[ui.pequeno,{color:cores.amarelo}]}>● Aluno sinalizou que foi coletado; confirme o embarque</Text>}
            <View style={{marginTop:7}}><Etiqueta texto={p.embarcou_em?'EMBARCOU':p.faltou_em?'AUSENTE':'AGUARDANDO'} tom={p.embarcou_em?'verde':p.faltou_em?'vermelho':'amarelo'}/></View>
          </View>
          {viagemAtiva.status==='em_andamento' && <Pressable accessibilityRole="button"
            accessibilityLabel={p.embarcou_em?'Desfazer embarque':'Confirmar embarque'}
            disabled={ocupado} onPress={() => void registrarPresenca(p.reserva_id,!p.embarcou_em)}
            style={{backgroundColor:p.embarcou_em?cores.superficie2:cores.amarelo,padding:12,borderRadius:10}}>
            <Text style={{color:p.embarcou_em?cores.texto:'#181818',fontWeight:'900'}}>{p.embarcou_em?'Desfazer':'Embarcou'}</Text>
          </Pressable>}
        </View>)}
      </>}
      <SegurancaConta token={token} sair={onSair}/>
      <BotaoAcao tipo="secundario" titulo="Sair da conta" onPress={onSair}/>
    </ScrollView>
  </View>;
}
