// ReservaModal: seleciona um ponto de coleta municipal antes de criar a reserva.
// consultarParadas é importada de services/transporteService (GET autenticado da API).
// A página pai decide quando confirmar; este componente não altera o banco diretamente.
// Importações principais: ../../components/Interface, ../../services/transporteService, ../../types/transporte, ../../styles/design.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { BotaoAcao, Etiqueta } from '../../components/Interface';
import { consultarParadas } from '../../services/transporteService';
import type { Parada, Viagem } from '../../types/transporte';
import { cores, ui } from '../../styles/design';

export function ReservaModal({viagem,token,ocupado,onFechar,onConfirmar}:{
  viagem: Viagem|null; token:string; ocupado:boolean; onFechar:()=>void;
  onConfirmar:(paradaId:number)=>Promise<boolean>;
}) {
  const [paradas,setParadas]=useState<Parada[]>([]);
  const [selecionado,setSelecionado]=useState<number|null>(null);
  const [erro,setErro]=useState('');
  const [buscando,setBuscando]=useState(false);

  // carregar(): traz apenas pontos predefinidos na rota escolhida pela prefeitura.
  useEffect(()=>{let ativo=true;setParadas([]);setSelecionado(null);setErro('');
    if(!viagem)return;setBuscando(true);
    void consultarParadas(token,viagem.rota_id).then(r=>{if(ativo)setParadas(r)})
      .catch(e=>{if(ativo)setErro(e instanceof Error?e.message:'Falha ao consultar pontos.')})
      .finally(()=>{if(ativo)setBuscando(false)});
    return ()=>{ativo=false};
  },[viagem?.id,token]);

  // confirmar(): impede reserva sem escolha explícita do ponto.
  async function confirmar(){if(selecionado===null||ocupado)return;
    const sucesso=await onConfirmar(selecionado);if(sucesso)onFechar();
  }
  return <Modal visible={viagem!==null} transparent animationType="slide" onRequestClose={onFechar}>
    <View style={{flex:1,justifyContent:'center',padding:18,backgroundColor:'#000c'}}>
      <View style={[ui.card,{maxHeight:'85%',padding:22,borderColor:cores.amarelo}]}>
        <Text style={ui.legenda}>RESERVA DE VAGA</Text>
        <Text style={[ui.secao,{marginTop:10}]}>Escolha seu ponto de coleta</Text>
        <Text style={ui.subtitulo}>{viagem?.rota_nome} · {viagem?.turno==='matutino'?'Matutino':'Noturno'}</Text>
        {buscando?<ActivityIndicator color={cores.amarelo}/>:null}
        {erro?<Text style={{color:'#ff7777'}}>{erro}</Text>:null}
        {!buscando && paradas.length===0?<Text style={ui.subtitulo}>A prefeitura ainda não cadastrou pontos para esta rota.</Text>:null}
        <ScrollView contentContainerStyle={{gap:8,paddingVertical:12}}>
          {paradas.map(p=><Pressable key={p.id} accessibilityRole="radio"
            accessibilityState={{selected:selecionado===p.id}} onPress={()=>setSelecionado(p.id)}
            style={[ui.card,{padding:14,marginTop:0,borderColor:selecionado===p.id?cores.amarelo:cores.borda}]}> 
            <View style={ui.linha}><Text style={ui.valor}>{p.nome}</Text>
              {selecionado===p.id&&<Etiqueta texto="ESCOLHIDO" tom="amarelo"/>}</View>
            <Text style={ui.pequeno}>{p.bairro||'Ponto municipal'} · Coleta prevista: {viagem ? new Date(new Date(viagem.partida).getTime()+p.minutos_apos_partida*60000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'}) : '--:--'}</Text>
          </Pressable>)}
        </ScrollView>
        <BotaoAcao titulo={ocupado?'Confirmando...':'Confirmar reserva neste ponto'}
          desabilitado={ocupado||buscando||selecionado===null} onPress={()=>void confirmar()}/>
        <BotaoAcao titulo="Voltar sem reservar" tipo="secundario" onPress={onFechar}/>
      </View>
    </View>
  </Modal>;
}
