// RouteSection: acompanhamento por etapas e ponto de coleta, sem mapa geográfico.
// consultarReservas/consultarViagens e sinalizar... são importadas do serviço HTTP.
// ProgressoViagem e Itinerario são componentes visuais, sem acesso ao banco.
// Importações principais: ../../components/Interface, ../../components/ProgressoViagem, ../../components/Itinerario, ../../services/transporteService.
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { BotaoAcao, Cartao, Etiqueta, Vazio } from '../../components/Interface';
import { ProgressoViagem } from '../../components/ProgressoViagem';
import { Itinerario } from '../../components/Itinerario';
import { consultarParadas, consultarReservas, consultarViagens,
  sinalizarChegada, sinalizarEmbarque } from '../../services/transporteService';
import { cores, ui } from '../../styles/design';
import type { Parada, Reserva, Viagem } from '../../types/transporte';

export function RouteSection({token,viagens,viagemInicial}:{
  token:string;viagens:Viagem[];viagemInicial?:Viagem|null;
}) {
  const [selecionada,setSelecionada]=useState<number|null>(viagemInicial?.id??null);
  const [paradas,setParadas]=useState<Parada[]>([]);
  const [reservas,setReservas]=useState<Reserva[]>([]);
  const [atuais,setAtuais]=useState<Viagem[]>(viagens);
  const [ocupado,setOcupado]=useState(false);
  const [carregando,setCarregando]=useState(false);
  useEffect(()=>{if(viagemInicial)setSelecionada(viagemInicial.id)},[viagemInicial?.id]);
  const viagem=atuais.find(v=>v.id===selecionada)??viagens.find(v=>v.id===selecionada)??viagemInicial??null;
  const reserva=reservas.find(r=>!r.cancelada_em && r.viagem.id===viagem?.id)??null;

  // atualizar(): consulta estados da API; nunca estima progressão por GPS ou distância.
  async function atualizar(){setCarregando(true);
    try {const [lista,agendadas]=await Promise.all([consultarReservas(token),consultarViagens(token)]);
      setReservas(lista);setAtuais(agendadas);
      const atual=agendadas.find(v=>v.id===selecionada)??viagem;
      if(atual)setParadas(await consultarParadas(token,atual.rota_id));
    }catch(e){Alert.alert('Percurso',e instanceof Error?e.message:'Falha ao atualizar.');}
    finally{setCarregando(false)}
  }
  useEffect(()=>{void atualizar()},[token,selecionada]);
  useEffect(()=>{if(!viagem||viagem.status==='concluida')return;
    const timer=setInterval(()=>void atualizar(),30000);
    return ()=>clearInterval(timer);
  },[token,selecionada,viagem?.status]);

  // sinalizar(): grava a ação do aluno; embarque precisa confirmação do motorista.
  async function sinalizar(etapa:'chegada'|'embarque'){
    if(!reserva||ocupado)return;setOcupado(true);
    try {if(etapa==='chegada')await sinalizarChegada(token,reserva.reserva_id);
      else await sinalizarEmbarque(token,reserva.reserva_id);
      await atualizar();
      Alert.alert('Registrado',etapa==='chegada'?'A prefeitura e o motorista poderão ver que você chegou ao ponto.':'Embarque sinalizado. Aguarde a confirmação do motorista.');
    }catch(e){Alert.alert('Etapa indisponível',e instanceof Error?e.message:'Tente novamente.');}
    finally{setOcupado(false)}
  }
  return <>
    <Text style={ui.legenda}>ACOMPANHAMENTO</Text>
    <Text style={[ui.titulo,{marginTop:8}]}>Percurso da viagem</Text>
    <Text style={ui.subtitulo}>Etapas registradas por aluno e motorista. Sem rastreamento obrigatório.</Text>
    {reservas.length>1 && <View style={{gap:7,marginVertical:12}}>{reservas.filter(r=>!r.cancelada_em).map(r=><Pressable
      key={r.reserva_id} accessibilityRole="button" onPress={()=>setSelecionada(r.viagem.id)}
      style={[ui.card,{padding:12,marginTop:0,borderColor:selecionada===r.viagem.id?cores.amarelo:cores.borda}]}>
      <Text style={ui.valor}>{r.viagem.rota_nome} · {new Date(r.viagem.partida).toLocaleDateString('pt-BR')}</Text>
    </Pressable>)}</View>}
    {!viagem?<Vazio titulo="Sem viagem selecionada" detalhe="Faça uma reserva no calendário."/>:<>
      <Cartao destaque><View style={ui.linha}><Text style={ui.valor}>{viagem.rota_nome}</Text>
        <Etiqueta texto={viagem.status==='agendada'?'AGENDADA':viagem.status==='em_andamento'?'EM ROTA':viagem.status==='cancelada'?'CANCELADA':'CONCLUÍDA'}
          tom={viagem.status==='em_andamento'?'verde':'amarelo'}/></View>
        <Text style={ui.subtitulo}>Turno: {viagem.turno==='matutino'?'Matutino':'Noturno'}</Text>
        <Itinerario origem={viagem.origem} destino={viagem.destino} paradas={paradas}
          concluido={viagem.status==='concluida'}/>
        <Text style={[ui.valor,{marginTop:12,color:cores.amarelo}]}>Seu ponto: {reserva?.parada_nome??'Reserve a viagem e escolha o ponto de coleta'}</Text>
        {reserva && <>
          <ProgressoViagem reserva={reserva}/>
          {!reserva.chegou_ponto_em && viagem.status==='agendada' && <BotaoAcao titulo="Estou no ponto de coleta"
            desabilitado={ocupado} onPress={()=>void sinalizar('chegada')}/>}
          {reserva.chegou_ponto_em && !reserva.embarque_sinalizado_em && !reserva.embarcou_em && viagem.status==='em_andamento'
            && <BotaoAcao titulo="Fui coletado pelo ônibus" desabilitado={ocupado}
              onPress={()=>void sinalizar('embarque')}/>}
          {reserva.embarque_sinalizado_em && !reserva.embarcou_em && <Text style={ui.pequeno}>Aguardando confirmação de embarque pelo motorista.</Text>}
        </>}
        <BotaoAcao tipo="secundario" titulo={carregando?'Atualizando...':'Atualizar progresso'}
          desabilitado={carregando||ocupado} onPress={()=>void atualizar()}/>
      </Cartao>
    </>}
  </>;
}
