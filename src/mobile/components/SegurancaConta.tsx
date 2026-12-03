// SegurancaConta: troca autenticada da senha sem expor JWT em logs.
// alterarSenha vem de services/senhaService; o backend revoga tokens antigos.

// Importações principais: ./Interface, ../services/senhaService, ../styles/design, react.
import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { BotaoAcao, Cartao } from './Interface';
import { alterarSenha } from '../services/senhaService';
import { cores, ui } from '../styles/design';

export function SegurancaConta({ token, sair, obrigatoria = false }: {
  token: string; sair: () => void; obrigatoria?: boolean;
}) {
  const [antiga, setAntiga] = useState('');
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function confirmar() {
    if (nova.length < 8 || nova !== confirmacao) {
      Alert.alert('Senha', 'Informe pelo menos 8 caracteres e confirme a nova senha.'); return;
    }
    setOcupado(true);
    try {
      await alterarSenha(token, antiga, nova);
      setAntiga(''); setNova(''); setConfirmacao('');
      Alert.alert('Senha alterada', 'Entre novamente com a nova senha.', [{text:'OK', onPress:sair}]);
    } catch(e) {Alert.alert('Falha ao alterar', e instanceof Error ? e.message : 'Tente novamente.');}
    finally {setOcupado(false);}
  }
  return <Cartao destaque={obrigatoria}>
    <Text style={ui.valor}>{obrigatoria ? 'Troque a senha temporária' : 'Segurança da conta'}</Text>
    {obrigatoria && <Text style={ui.subtitulo}>A prefeitura atribuiu uma senha temporária. Defina sua senha antes de continuar.</Text>}
    {(['Senha atual', 'Nova senha', 'Confirmar nova senha'] as const).map((titulo, i) => <View key={titulo}>
      <Text style={[ui.label,{marginTop:10}]}>{titulo}</Text>
      <TextInput style={ui.entrada} secureTextEntry autoCapitalize="none"
        placeholder={titulo} placeholderTextColor={cores.cinza}
        value={[antiga,nova,confirmacao][i]} onChangeText={[setAntiga,setNova,setConfirmacao][i]}
        editable={!ocupado}/>
    </View>)}
    <BotaoAcao titulo={ocupado ? 'Salvando...' : 'Alterar senha'} desabilitado={ocupado} onPress={() => void confirmar()}/>
  </Cartao>;
}
