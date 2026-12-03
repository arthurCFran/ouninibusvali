// Itinerario: linha visual de paradas, semelhante ao wireframe de percurso.
// Se nenhuma parada foi cadastrada, apresenta somente origem e destino.
// Props: dados já consultados pelo serviço de transporte, sem chamar API na UI.
import { Text, View } from 'react-native';
import { cores, ui } from '../styles/design';
import type { Parada } from '../types/transporte';

export function Itinerario({ origem, destino, paradas = [], concluido = false }: {
  origem: string; destino: string; paradas?: Parada[]; concluido?: boolean;
}) {
  const itens = [{ nome: origem, anotacao: 'Origem da viagem' },
    ...paradas.map(p => ({ nome: p.nome, anotacao: `${p.bairro ? p.bairro + ' · ' : ''}+${p.minutos_apos_partida} min previstos` })),
    { nome: destino, anotacao: 'Destino final' }];
  return <View style={{ marginTop: 12 }}>{itens.map((p, i) => <View key={i} style={{ flexDirection: 'row', minHeight: i === itens.length - 1 ? 44 : 62 }}>
    <View style={{ width: 23, alignItems: 'center' }}>
      <View style={{ width: i === 0 || i === itens.length - 1 ? 14 : 10, height: i === 0 || i === itens.length - 1 ? 14 : 10,
        borderRadius: 7, borderWidth: 2, borderColor: i === itens.length - 1 && !concluido ? cores.cinza : cores.amarelo,
        backgroundColor: i === 0 ? cores.amarelo : cores.superficie }}/>
      {i !== itens.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: '#7c691b' }}/>}</View>
    <View style={{ flex: 1, paddingLeft: 10, paddingBottom: 12 }}>
      <Text style={ui.valor}>{p.nome}</Text><Text style={ui.pequeno}>{p.anotacao}</Text>
    </View>
  </View>)}</View>;
}
