// useAuth(): login, restauração de token e logout seguro.
// autenticar/consultarUsuario vêm de services/authService (API FastAPI).
// guardarToken/recuperarToken/apagarToken vêm de services/sessaoSegura (Expo SecureStore).

// Importações principais: ../services/authService, ../services/sessaoSegura, ../types/usuario, react.
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { autenticar, consultarUsuario } from '../services/authService';
import { apagarToken, guardarToken, recuperarToken } from '../services/sessaoSegura';
import type { Sessao } from '../types/usuario';

export function useAuth() {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [restaurando, setRestaurando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  // restaurar(): consulta /auth/me para não confiar em perfis desatualizados do aparelho.
  useEffect(() => {
    let ativo = true;
    async function restaurar() {
      try {
        const token = await recuperarToken();
        if (token) {
          const usuario = await consultarUsuario(token);
          if (ativo) setSessao({ access_token: token, usuario });
        }
      } catch (e) {
        // Sem conexão com o Render não significa token inválido: preserve a sessão segura.
        if (e instanceof Error && e.message === 'SESSAO_EXPIRADA') {
          await apagarToken().catch(() => {});
        }
      } finally {
        if (ativo) setRestaurando(false);
      }
    }
    void restaurar();
    return () => { ativo = false; };
  }, []);

  async function entrar(email: string, senha: string) {
    if (carregando) return;
    if (!email.trim() || !senha) {
      Alert.alert('Preencha os campos', 'Informe seu e-mail e sua senha.'); return;
    }
    setCarregando(true);
    try {
      const dados = await autenticar(email, senha);
      await guardarToken(dados.access_token);
      setSessao(dados);
    } catch (e) {
      Alert.alert('Não foi possível entrar', e instanceof Error ? e.message : 'Falha na conexão.');
    } finally { setCarregando(false); }
  }

  async function atualizarStatus() {
    if (!sessao || atualizando) return;
    const tokenAtual = sessao.access_token;
    setAtualizando(true);
    try {
      const usuario = await consultarUsuario(tokenAtual);
      setSessao(atual => atual?.access_token === tokenAtual ? {...atual,usuario} : atual);
    } catch (e) {
      if (e instanceof Error && e.message === 'SESSAO_EXPIRADA') {
        await sair(); Alert.alert('Sessão expirada', 'Entre novamente para continuar.');
      } else Alert.alert('Atualização indisponível', e instanceof Error ? e.message : 'Tente novamente.');
    } finally { setAtualizando(false); }
  }

  async function sair() {
    setSessao(null);
    await apagarToken().catch(() => {});
  }
  return {sessao, carregando, restaurando, atualizando, entrar, atualizarStatus, sair};
}
