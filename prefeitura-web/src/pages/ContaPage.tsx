// ContaPage: troca senha de agente e gera códigos de recuperação autorizados.
// apiGestao (services/gestaoService) gerencia JWT; a própria API invalida sessões antigas.
// Códigos temporários são exibidos uma única vez; não são gravados pelo frontend.

// Importações principais: ../services/gestaoService, ../services/api, react.
import { useState } from 'react'
import type { FormEvent } from 'react'
import { apiGestao } from '../services/gestaoService'
import { descricaoErro } from '../services/api'

type Props = { token: string; onVoltar: () => void; onSenhaAlterada: () => void; obrigatoria?: boolean }
export function ContaPage({ token, onVoltar, onSenhaAlterada, obrigatoria = false }: Props) {
  const [antiga, setAntiga] = useState('')
  const [nova, setNova] = useState('')
  const [usuarioId, setUsuarioId] = useState('')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function trocarSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setOcupado(true); setErro('')
    try {
      await apiGestao(token, '/auth/alterar-senha', 'POST', {senha_atual: antiga, nova_senha: nova})
      setAntiga(''); setNova(''); onSenhaAlterada()
    } catch (e) { setErro(descricaoErro(e, 'Não foi possível trocar a senha.')) }
    finally { setOcupado(false) }
  }
  async function gerarCodigo() {
    if(!window.confirm('Você verificou presencialmente a identidade do titular?')) return
    setOcupado(true); setErro(''); setCodigo('')
    try {
      const r = await apiGestao<{codigo: string}>(token, `/prefeitura/usuarios/${Number(usuarioId)}/codigo-recuperacao`, 'POST')
      setCodigo(r.codigo)
    } catch (e) { setErro(descricaoErro(e, 'Não foi possível gerar o código.')) }
    finally { setOcupado(false) }
  }
  return <>
    {!obrigatoria && <button className="voltar" onClick={onVoltar}>← Voltar ao painel</button>}
    <span className="etiqueta">SEGURANÇA</span><h1>{obrigatoria ? 'Defina uma nova senha' : 'Segurança e recuperação'}</h1>
    <p>{obrigatoria ? 'Para utilizar o painel, altere sua senha temporária.' : 'Troque sua senha ou ajude um usuário após verificar sua identidade.'}</p>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    <form className="gestao-form" onSubmit={e => void trocarSenha(e)}>
      <h2>Alterar minha senha</h2>
      <label>Senha atual<input type="password" required value={antiga} onChange={e => setAntiga(e.target.value)} autoComplete="current-password"/></label>
      <label>Nova senha<input type="password" required minLength={8} maxLength={72} value={nova} onChange={e => setNova(e.target.value)} autoComplete="new-password"/></label>
      <button className="salvar-gestao" disabled={ocupado}>{ocupado ? 'Aguarde...' : 'Alterar senha e sair'}</button>
    </form>
    {!obrigatoria && <section className="gestao-form recuperacao-assistida">
      <h2>Recuperação assistida</h2>
      <p>Identifique o titular presencialmente. O código de 6 dígitos vale por 20 minutos e só pode ser usado uma vez.</p>
      <label>Número do cadastro do usuário<input type="number" min="1" value={usuarioId} onChange={e => setUsuarioId(e.target.value)}/></label>
      <button className="salvar-gestao" type="button" disabled={ocupado || !usuarioId} onClick={() => void gerarCodigo()}>Gerar código de recuperação</button>
      {codigo && <div className="alerta sucesso"><strong>Exiba apenas ao titular:</strong><p className="codigo-recuperacao">{codigo}</p>
        <button type="button" className="botao-atualizar" onClick={() => setCodigo('')}>Apagar da tela</button></div>}
    </section>}
  </>
}
