// LoginScreen: autenticação visual de estudante ou motorista no padrão Figma.
// Marca/Campo/Botao vêm de components; onEntrar é fornecido pelo useAuth via App.
// O perfil efetivo é validado no backend, não apenas pelo seletor visual.

// Importações principais: ../components/Marca, ../components/Botao, ../components/Campo, ../styles/estilos.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Marca } from '../components/Marca';
import { Botao } from '../components/Botao';
import { Campo } from '../components/Campo';
import { estilos } from '../styles/estilos';
import { cores } from '../styles/design';
import { recuperarSenha } from '../services/senhaService';
import { Alert } from 'react-native';

type Props = {
  carregando: boolean;
  onEntrar: (email: string, senha: string) => Promise<void>;
  onCriarConta: () => void;
};

export function LoginScreen({ carregando, onEntrar, onCriarConta }: Props) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [perfil, setPerfil] = useState<'aluno' | 'motorista'>('aluno');
  const [recuperando, setRecuperando] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [recuperacaoOcupada, setRecuperacaoOcupada] = useState(false);

  // finalizarRecuperacao(): troca senha com o código emitido pela prefeitura.
  async function finalizarRecuperacao() {
    if (novaSenha.length < 8 || novaSenha !== confirmacao) {
      Alert.alert('Recuperação', 'Confirme a nova senha com pelo menos 8 caracteres.'); return;
    }
    setRecuperacaoOcupada(true);
    try {
      await recuperarSenha(email.trim(), codigo, novaSenha);
      setCodigo(''); setNovaSenha(''); setConfirmacao(''); setRecuperando(false);
      Alert.alert('Senha redefinida', 'Faça login com a nova senha.');
    } catch (e) { Alert.alert('Código recusado', e instanceof Error ? e.message : 'Tente novamente.'); }
    finally {setRecuperacaoOcupada(false);}
  }

  return <KeyboardAvoidingView style={estilos.container}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <StatusBar style="light" />
    <ScrollView contentContainerStyle={estilos.content} keyboardShouldPersistTaps="handled">
      <Marca />
      <View style={estilos.form}>
        <Text style={estilos.title}>Bem-vindo</Text>
        <Text style={estilos.description}>Entre para acessar seu transporte universitário.</Text>
        <View style={{ flexDirection:'row', backgroundColor: cores.superficie2, borderRadius: 14,
          padding:5, marginBottom: 27, borderWidth: 1, borderColor: cores.bordaSuave }}>
          {(['aluno','motorista'] as const).map(tipo => <Pressable key={tipo}
            accessibilityRole="tab" accessibilityState={{selected: perfil === tipo}}
            onPress={() => setPerfil(tipo)} style={{ flex:1,alignItems:'center',paddingVertical:12,
              backgroundColor:perfil===tipo?cores.amarelo:'transparent',borderRadius:10 }}>
            <Text style={{ fontWeight:'800',fontSize:13,color:perfil===tipo?'#151515':cores.cinza }}>
              {tipo === 'aluno' ? 'Estudante' : 'Motorista'}</Text>
          </Pressable>)}
        </View>
        {recuperando ? <>
          <Text style={estilos.description}>Solicite presencialmente um código à prefeitura após confirmar sua identidade.</Text>
          <Campo rotulo="E-mail da conta" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
            editable={!recuperacaoOcupada}/>
          <Campo rotulo="Código de 6 dígitos" value={codigo}
            onChangeText={valor => setCodigo(valor.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} editable={!recuperacaoOcupada}/>
          <Campo rotulo="Nova senha" value={novaSenha} onChangeText={setNovaSenha}
            secureTextEntry autoCapitalize="none" editable={!recuperacaoOcupada}/>
          <Campo rotulo="Confirme a nova senha" value={confirmacao} onChangeText={setConfirmacao}
            secureTextEntry autoCapitalize="none" editable={!recuperacaoOcupada}/>
          <Botao texto={recuperacaoOcupada?'Aguarde...':'Redefinir senha'} disabled={recuperacaoOcupada || !email.trim() || codigo.length !== 6}
            onPress={() => void finalizarRecuperacao()}/>
          <Botao texto="Voltar ao login" secundario onPress={() => setRecuperando(false)}/>
        </> : <>
        <Campo rotulo="E-mail" value={email} onChangeText={setEmail} editable={!carregando}
          placeholder="seu@email.com" keyboardType="email-address" autoCapitalize="none"
          autoCorrect={false} autoComplete="email" />
        <Campo rotulo="Senha" value={senha} onChangeText={setSenha} editable={!carregando}
          placeholder="Sua senha" secureTextEntry={!mostrarSenha} autoCapitalize="none"
          autoCorrect={false} autoComplete="current-password" returnKeyType="go"
          onSubmitEditing={() => void onEntrar(email, senha)} />
        <Pressable style={estilos.showPassword} onPress={() => setMostrarSenha(valor => !valor)}
          disabled={carregando} accessibilityRole="button">
          <Text style={estilos.link}>{mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}</Text>
        </Pressable>
        <Botao texto={carregando ? 'Entrando...' : 'Entrar'}
          disabled={carregando} onPress={() => void onEntrar(email, senha)} />
        <Botao texto="Esqueci minha senha / Tenho código" secundario onPress={() => setRecuperando(true)}/>
        {perfil === 'aluno' ? <View style={{ marginTop: 16 }}>
          <Text style={[estilos.footer,{marginTop:0,marginBottom:7}]}>Ainda não tem uma conta?</Text>
          <Botao secundario texto="Cadastre-se" onPress={onCriarConta} disabled={carregando}/>
        </View> : <Text style={[estilos.footer,{marginTop:20}]}>
          Seu cadastro de motorista é realizado pela prefeitura.</Text>}
        </>}
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
