// App: alterna entre login, cadastro e perfil autenticado.
// Importações principais: ./src/mobile/components/SegurancaConta, ./src/mobile/styles/design, ./src/mobile/hooks/useAuth, ./src/mobile/screens/LoginScreen.
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SegurancaConta } from './src/mobile/components/SegurancaConta';
import { cores, ui } from './src/mobile/styles/design';
import { useAuth } from './src/mobile/hooks/useAuth';
import { LoginScreen } from './src/mobile/screens/LoginScreen';
import { ProfileScreen } from './src/mobile/screens/ProfileScreen';
import Cadastro from './Cadastro';
import { AlunoDashboard } from './src/mobile/screens/AlunoDashboard';
import { MotoristaDashboard } from './src/mobile/screens/MotoristaDashboard';

export default function App() {
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const auth = useAuth();

  if (auth.restaurando) {
    return <View style={[ui.pagina,{justifyContent:'center',alignItems:'center'}]}>
      <ActivityIndicator color={cores.amarelo} size="large" />
    </View>;
  }

  if (auth.sessao?.usuario.troca_senha_obrigatoria) {
    return <View style={[ui.pagina,{justifyContent:'center',padding:24}]}>
      <SegurancaConta obrigatoria token={auth.sessao.access_token} sair={() => void auth.sair()}/>
    </View>;
  }

  if (cadastroAberto) {
    return <Cadastro onVoltar={() => setCadastroAberto(false)} />;
  }

  if (auth.sessao?.usuario.perfil === 'aluno' && auth.sessao.usuario.status === 'aprovado') {
    return <AlunoDashboard usuario={auth.sessao.usuario} token={auth.sessao.access_token}
      onAtualizarStatus={auth.atualizarStatus} onSair={auth.sair} />;
  }

  if (auth.sessao?.usuario.perfil === 'motorista' && auth.sessao.usuario.status === 'aprovado') {
    return <MotoristaDashboard usuario={auth.sessao.usuario} token={auth.sessao.access_token}
      onSair={auth.sair} />;
  }

  if (auth.sessao) {
    return <ProfileScreen usuario={auth.sessao.usuario} token={auth.sessao.access_token} carregando={auth.atualizando}
      onAtualizar={auth.atualizarStatus} onSair={auth.sair} />;
  }

  return <LoginScreen carregando={auth.carregando} onEntrar={auth.entrar}
    onCriarConta={() => setCadastroAberto(true)} />;
}
