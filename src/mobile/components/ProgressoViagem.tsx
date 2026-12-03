// ProgressoViagem: exibe etapas operacionais; não calcula posição GPS nem ETA.
// Recebe Reserva (types/transporte) e é estritamente visual (sem requisições).
// Importações principais: ../types/transporte, ../styles/design, react-native.
import { Text, View } from 'react-native';
import type { Reserva } from '../types/transporte';
import { cores, ui } from '../styles/design';

export function ProgressoViagem({reserva}:{reserva:Reserva}) {
  const status=reserva.viagem.status;
  const cancelada=status==='cancelada';
  const etapas=[
    {rotulo:'Vaga reservada',ok:true},
    {rotulo:'Chegou ao ponto',ok:Boolean(reserva.chegou_ponto_em)},
    {rotulo:'Motorista iniciou viagem',ok:status==='em_andamento'||status==='concluida'},
    {rotulo:'Aluno sinalizou embarque',ok:Boolean(reserva.embarque_sinalizado_em)},
    {rotulo:'Motorista confirmou embarque',ok:Boolean(reserva.embarcou_em)},
    {rotulo:'Viagem concluída',ok:status==='concluida'},
  ];
  const feitos=etapas.filter(x=>x.ok).length;
  return <View style={[ui.card,{marginTop:10}]}>
    <Text style={ui.legenda}>{cancelada ? 'VIAGEM CANCELADA' : 'PROGRESSO DA VIAGEM'}</Text>
    {cancelada && <Text style={[ui.subtitulo,{color:cores.vermelho}]}>Etapas interrompidas. A reserva foi preservada no histórico.</Text>}
    <Text style={[ui.valor,{fontSize:21,marginVertical:10}]}>{feitos}/{etapas.length} etapas registradas</Text>
    <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:etapas.length,now:feitos}}
      style={{height:9,backgroundColor:cores.superficie2,borderRadius:10,overflow:'hidden',marginBottom:15}}>
      <View style={{height:9,width:`${100*feitos/etapas.length}%`,backgroundColor:cores.amarelo,borderRadius:10}}/>
    </View>
    {etapas.map((etapa,i)=><View key={etapa.rotulo} style={{flexDirection:'row',gap:10,alignItems:'center',marginVertical:5}}>
      <Text style={{color:etapa.ok?cores.verde:cores.cinza,fontSize:17}}>{etapa.ok?'●':'○'}</Text>
      <Text style={{color:etapa.ok?cores.texto:cores.cinzaClaro,fontSize:13}}>{i+1}. {etapa.rotulo}</Text>
    </View>)}
    <Text style={[ui.pequeno,{marginTop:12}]}>Esta barra mostra confirmações de etapas, não distância percorrida ou localização em tempo real.</Text>
  </View>;
}
