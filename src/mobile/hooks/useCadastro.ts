// useCadastro: controla formulário, reenvio, seleção e envio de PDF.
// Importações principais: ../services/authService, ../services/alunoService, ../services/pdfService, ../utils/validacao.
import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { autenticar } from '../services/authService';
import { cadastrarAluno, enviarComprovante } from '../services/alunoService';
import { selecionarArquivoPdf } from '../services/pdfService';
import type { ArquivoPDF } from '../services/pdfService';
import { validarCadastro } from '../utils/validacao';

export function useCadastro() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [bairro, setBairro] = useState('');
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacaoSenha, setConfirmacaoSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [arquivo, setArquivo] = useState<ArquivoPDF | null>(null);
  const [selecionando, setSelecionando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [contaCriada, setContaCriada] = useState(false);
  const [modoReenvio, setModoReenvio] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const operacaoEmCurso = useRef(false);
  const apenasDocumento = contaCriada || modoReenvio;
  const ocupado = selecionando || enviando;

  async function selecionarPdf() {
    if (operacaoEmCurso.current) return;
    operacaoEmCurso.current = true;
    setSelecionando(true);
    try {
      const escolhido = await selecionarArquivoPdf();
      if (escolhido) setArquivo(escolhido);
    } catch (erro) {
      Alert.alert('Não foi possível selecionar', erro instanceof Error ? erro.message : 'Tente novamente.');
    } finally {
      setSelecionando(false);
      operacaoEmCurso.current = false;
    }
  }

  function alternarModo() {
    if (operacaoEmCurso.current || contaCriada) return;
    setModoReenvio(anterior => !anterior);
    setSenha('');
    setConfirmacaoSenha('');
    setMostrarSenha(false);
  }

  async function cadastrarOuEnviar() {
    if (operacaoEmCurso.current || concluido) return;
    const erroCampos = validarCadastro({ nome, email, cpf, matricula, senha, confirmacaoSenha, apenasDocumento });
    if (erroCampos) { Alert.alert('Confira os dados', erroCampos); return; }
    if (!arquivo) { Alert.alert('Comprovante obrigatório', 'Selecione o comprovante PDF.'); return; }

    operacaoEmCurso.current = true;
    setEnviando(true);
    let cadastroSalvo = contaCriada;
    let etapa: 'cadastro' | 'login' | 'envio' = 'cadastro';
    try {
      const emailNormalizado = email.trim().toLowerCase();
      if (!apenasDocumento) {
        try {
          await cadastrarAluno({
            nome: nome.trim(), email: emailNormalizado,
            cpf, matricula: matricula.trim(), senha, bairro: bairro.trim() || undefined,
          });
        } catch (erro) {
          if (erro instanceof Error && erro.message === 'CADASTRO_EXISTENTE') {
            Alert.alert('Dados já cadastrados',
              'Se essa conta é sua, use a opção de conta existente para enviar o PDF.', [
                { text: 'Voltar', style: 'cancel' },
                { text: 'Usar conta existente', onPress: () => setModoReenvio(true) },
              ]);
            return;
          }
          throw erro;
        }
        cadastroSalvo = true;
        setContaCriada(true);
      }
      etapa = 'login';
      const sessao = await autenticar(emailNormalizado, senha);
      etapa = 'envio';
      await enviarComprovante(sessao.access_token, arquivo.conteudo);
      setSenha(''); setConfirmacaoSenha(''); setMostrarSenha(false);
      setArquivo(null); setConcluido(true);
    } catch (erro) {
      const detalhe = erro instanceof Error
        ? erro.name === 'AbortError' ? 'A conexão demorou demais. Tente novamente.' : erro.message
        : 'Não foi possível concluir a solicitação. Tente novamente.';
      const orientacao = cadastroSalvo
        ? '\n\nA conta foi criada. Você pode tentar enviar o PDF novamente.'
        : etapa === 'cadastro' && !apenasDocumento
          ? '\n\nSe a conexão caiu após salvar a conta, use a opção de conta existente.' : '';
      Alert.alert(etapa === 'envio' ? 'Não foi possível enviar o PDF' : 'Não foi possível concluir', detalhe + orientacao);
    } finally {
      setEnviando(false);
      operacaoEmCurso.current = false;
    }
  }

  return {
    nome, setNome, email, setEmail, cpf, setCpf, bairro, setBairro, matricula, setMatricula,
    senha, setSenha, confirmacaoSenha, setConfirmacaoSenha,
    mostrarSenha, setMostrarSenha, arquivo, selecionando, enviando,
    contaCriada, modoReenvio, concluido, apenasDocumento, ocupado,
    selecionarPdf, alternarModo, cadastrarOuEnviar,
  };
}
