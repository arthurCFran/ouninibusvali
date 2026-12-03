// CadastroScreen: jornada em duas etapas do protótipo (dados e comprovação).
// useCadastro (hooks) controla regras e API; Campo/Botao (components) renderizam UI.
// validarCadastro (utils) impede avançar com informações inválidas.

// Importações principais: ../components/Botao, ../components/Campo, ../hooks/useCadastro, ../utils/validacao.
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Botao } from '../components/Botao';
import { Campo } from '../components/Campo';
import { useCadastro } from '../hooks/useCadastro';
import { validarCadastro } from '../utils/validacao';
import { estilos } from '../styles/estilos';
import { cores } from '../styles/design';

type Props = { onVoltar: () => void };

export function CadastroScreen({ onVoltar }: Props) {
  const c = useCadastro();
  const [passo, setPasso] = useState<1 | 2>(1);
  const comprovante = passo === 2 || c.apenasDocumento;

  // avancar(): valida campos localmente antes de solicitar o arquivo PDF.
  function avancar() {
    const erro = validarCadastro({ nome:c.nome,email:c.email,cpf:c.cpf,
      matricula:c.matricula,senha:c.senha,confirmacaoSenha:c.confirmacaoSenha,apenasDocumento:false });
    if (erro) { Alert.alert('Confira os dados',erro); return; }
    setPasso(2);
  }

  if (c.concluido) return <ScrollView style={estilos.container} contentContainerStyle={estilos.content}>
    <View style={{alignItems:'center',marginBottom:24}}><Text style={{fontSize:50,color:cores.verde}}>✓</Text></View>
    <Text style={[estilos.title,{textAlign:'center'}]}>Comprovante enviado!</Text>
    <Text style={[estilos.description,{textAlign:'center'}]}>
      Seu cadastro está aguardando análise da Prefeitura. Entre para acompanhar a situação.
    </Text>
    <Botao texto="Ir para o login" onPress={onVoltar} />
  </ScrollView>;

  return <KeyboardAvoidingView style={estilos.container}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView contentContainerStyle={[estilos.content,{justifyContent:'flex-start'}]}
      keyboardShouldPersistTaps="handled">
      <View style={estilos.form}>
        <Text style={[estilos.title,{marginTop:25}]}>{comprovante ? 'Comprovante de matrícula' : 'Seus dados'}</Text>
        <Text style={estilos.description}>{c.apenasDocumento
          ? 'Entre na conta existente e reenvie seu PDF. Uma nova análise será necessária.'
          : comprovante ? 'Anexe o PDF fornecido pela universidade para concluir o cadastro.'
            : 'Preencha os campos com seus dados e matrícula acadêmica.'}</Text>
        <View style={{ flexDirection:'row',gap:8,marginBottom:24 }}>
          <View style={{flex:1,height:5,borderRadius:5,backgroundColor:cores.amarelo}}/>
          <View style={{flex:1,height:5,borderRadius:5,backgroundColor:comprovante?cores.amarelo:cores.borda}}/>
        </View>
        {!comprovante && <>
          <Campo rotulo="Nome completo" value={c.nome} onChangeText={c.setNome} editable={!c.ocupado}
            autoCapitalize="words" maxLength={150} placeholder="Seu nome completo" />
          <Campo rotulo="E-mail" value={c.email} onChangeText={c.setEmail}
            editable={!c.ocupado && !c.contaCriada} keyboardType="email-address"
            autoCapitalize="none" autoCorrect={false} maxLength={254} placeholder="seu@email.com" />
          <Campo rotulo="CPF sem pontuação" value={c.cpf} editable={!c.ocupado}
            onChangeText={v => c.setCpf(v.replace(/\D/g,''))}
            keyboardType="number-pad" maxLength={11} placeholder="00000000000" />
          <Campo rotulo="Bairro de embarque" value={c.bairro} editable={!c.ocupado}
            onChangeText={c.setBairro} maxLength={100} placeholder="Seu bairro" />
          <Campo rotulo="Matrícula acadêmica" value={c.matricula} editable={!c.ocupado}
            onChangeText={c.setMatricula} maxLength={30} placeholder="Número fornecido pela faculdade" />
        </>}
        {c.apenasDocumento && <Campo rotulo="E-mail" value={c.email}
          onChangeText={c.setEmail} editable={!c.ocupado && !c.contaCriada}
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />}
        {(!comprovante || c.apenasDocumento) && <Campo rotulo="Senha" value={c.senha}
          onChangeText={c.setSenha} editable={!c.ocupado} secureTextEntry={!c.mostrarSenha}
          autoCapitalize="none" autoCorrect={false} />}
        {!comprovante && <Campo rotulo="Confirmar senha" value={c.confirmacaoSenha}
          onChangeText={c.setConfirmacaoSenha} editable={!c.ocupado} secureTextEntry={!c.mostrarSenha}
          autoCapitalize="none" autoCorrect={false} />}
        {(!comprovante || c.apenasDocumento) && <Pressable style={estilos.showPassword}
          onPress={() => c.setMostrarSenha(v => !v)} disabled={c.ocupado} accessibilityRole="button">
          <Text style={estilos.link}>{c.mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}</Text>
        </Pressable>}
        {comprovante && <View style={{ padding:18,borderWidth:1,borderRadius:15,
          borderColor:cores.borda,backgroundColor:cores.superficie,marginBottom:14,alignItems:'center' }}>
          <Text style={{fontSize:36,color:cores.amarelo}}>▤</Text>
          <Text style={[estilos.title,{fontSize:17,marginTop:8}]}>Anexar PDF de matrícula</Text>
          <Text style={[estilos.description,{textAlign:'center',marginBottom:6}]}>
            Documento acadêmico · até 5 MB</Text>
          <Botao secundario texto={c.selecionando ? 'Selecionando...' : 'Escolher arquivo PDF'}
            disabled={c.ocupado} onPress={() => void c.selecionarPdf()}/>
          {c.arquivo && <Text style={[estilos.fileDetails,{marginTop:14}]}>
            {c.arquivo.nome} · {(c.arquivo.tamanho/1024).toFixed(1)} KB</Text>}
        </View>}
        {comprovante && <View style={{backgroundColor:'#332a15',borderRadius:12,padding:14,marginVertical:14}}>
          <Text style={{color:'#eed47f',fontSize:12,lineHeight:20}}>
            Seu cadastro será analisado pela prefeitura. A aprovação não é automática.</Text>
        </View>}
        {comprovante ? <Botao texto={c.enviando ? 'Enviando...' : c.apenasDocumento ? 'Reenviar PDF' : 'Concluir cadastro'}
          disabled={c.ocupado} onPress={() => void c.cadastrarOuEnviar()}/>
          : <Botao texto="Continuar" disabled={c.ocupado} onPress={avancar}/>}
        {comprovante && !c.apenasDocumento && <Botao secundario texto="Voltar aos dados"
          disabled={c.ocupado} onPress={() => setPasso(1)}/>}
        {!c.contaCriada && <Botao secundario
          texto={c.modoReenvio ? 'Criar nova conta' : 'Já tenho conta: reenviar documento'}
          disabled={c.ocupado} onPress={() => { c.alternarModo(); setPasso(1); }}/>
        }
        <Botao secundario texto="Voltar ao login" disabled={c.ocupado} onPress={onVoltar}/>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
