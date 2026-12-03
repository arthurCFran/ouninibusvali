// Avisos: lista mensagens internas e permite marcar a leitura.
// listarAvisos/lerAviso são importados de services/avisosService (API JWT).
// Não depende de notificações push ou mapa.

// Importações principais: ./Interface, ../services/avisosService, ../styles/design, react.
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { BotaoAcao, Cartao, Etiqueta, Vazio } from './Interface';
import { listarAvisos, lerAviso, type Aviso } from '../services/avisosService';
import { ui } from '../styles/design';

export function Avisos({ token }: { token: string }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [carregando, setCarregando] = useState(false);
  async function atualizar() {
    setCarregando(true);
    try { setAvisos(await listarAvisos(token)); }
    catch (e) { Alert.alert('Avisos', e instanceof Error ? e.message : 'Falha ao consultar.'); }
    finally { setCarregando(false); }
  }
  useEffect(() => { void atualizar(); }, [token]);
  async function marcar(aviso: Aviso) {
    try {
      await lerAviso(token, aviso.id);
      setAvisos(antigos => antigos.map(a => a.id === aviso.id ? { ...a, lido: true } : a));
    } catch(e) { Alert.alert('Aviso', e instanceof Error ? e.message : 'Falha ao registrar leitura.'); }
  }
  return <>
    <Text style={ui.legenda}>COMUNICAÇÃO MUNICIPAL</Text>
    <Text style={[ui.titulo, { marginTop: 8 }]}>Avisos</Text>
    <Text style={ui.subtitulo}>Cancelamentos e comunicados são atualizados pela prefeitura.</Text>
    <BotaoAcao titulo={carregando ? 'Atualizando...' : 'Atualizar avisos'} tipo="secundario"
      desabilitado={carregando} onPress={() => void atualizar()}/>
    {avisos.length === 0 && <Vazio titulo="Nenhum aviso" detalhe="Os comunicados aparecerão aqui."/>}
    {avisos.map(aviso => <Cartao key={aviso.id} destaque={!aviso.lido}>
      <View style={ui.linha}><Text style={ui.valor}>{aviso.titulo}</Text>
        <Etiqueta texto={aviso.lido ? 'LIDO' : 'NOVO'} tom={aviso.lido ? 'verde' : 'amarelo'}/></View>
      <Text style={[ui.subtitulo,{marginTop:9}]}>{aviso.mensagem}</Text>
      <Text style={ui.pequeno}>{new Date(aviso.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</Text>
      {!aviso.lido && <BotaoAcao tipo="secundario" titulo="Marcar como lido" onPress={() => void marcar(aviso)}/>}
    </Cartao>)}
  </>;
}
