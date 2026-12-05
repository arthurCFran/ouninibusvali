// LoginPage: formulário visual para autenticação de agentes aprovados.

// Importações principais: ../services/api, react.
import { useState } from 'react'
import type { FormEvent } from 'react'
import { requisitar, detalheHttp } from '../services/api'

type Props = {
  erro: string
  carregando: boolean
  onEntrar: (email: string, senha: string) => Promise<void>
}

export function LoginPage({ erro, carregando, onEntrar }: Props) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [recuperando, setRecuperando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [nova, setNova] = useState('')
  const [erroRecuperacao, setErroRecuperacao] = useState('')

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    await onEntrar(email, senha)
    setSenha('')
  }

  // concluirRecuperacao(): usa código temporário pessoal fornecido por agente autorizado.
  async function concluirRecuperacao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErroRecuperacao('')
    try {
      const resposta = await requisitar('/auth/recuperar-senha', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({email: email.trim(), codigo, nova_senha: nova}),
      })
      if (!resposta.ok) throw new Error(await detalheHttp(resposta, 'Código inválido ou expirado.'))
      setCodigo(''); setNova(''); setRecuperando(false)
      window.alert('Senha redefinida. Entre com a nova senha.')
    } catch(e) { setErroRecuperacao(e instanceof Error ? e.message : 'Falha na redefinição.') }
  }
  return (
    <main className="pagina-login">
      <section className="login-card">
        <div className="logo">OU</div>
        <h1>OUninibusvali</h1>
        <p className="subtitulo">Painel da Prefeitura</p>
        <h2>Acesso administrativo</h2>
        <p>Entre com suas credenciais de agente.</p>
        {recuperando ? <form onSubmit={e => void concluirRecuperacao(e)}>
          <p>Obtenha um código temporário com a prefeitura após confirmação de identidade.</p>
          <label>E-mail da conta<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}/></label>
          <label>Código de 6 dígitos<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={codigo} onChange={e => setCodigo(e.target.value.replace(/[^0-9]/g, ''))}/></label>
          <label>Nova senha<input required type="password" minLength={8} maxLength={72} value={nova} onChange={e => setNova(e.target.value)}/></label>
          {erroRecuperacao && <p className="erro" role="alert">{erroRecuperacao}</p>}
          <button type="submit">Redefinir senha</button>
          <button type="button" className="botao-atualizar" onClick={() => setRecuperando(false)}>Voltar ao login</button>
        </form> : <form onSubmit={evento => void enviar(evento)}>
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" value={email} autoComplete="username"
            placeholder="Seu e-mail" onChange={evento => setEmail(evento.target.value)} required />
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" value={senha} autoComplete="current-password"
            placeholder="Sua senha" onChange={evento => setSenha(evento.target.value)} required />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button type="submit" disabled={carregando}>{carregando ? 'Entrando...' : 'Entrar no painel'}</button>
        </form>}
        {!recuperando && <button type="button" className="botao-ajuda" onClick={() => setRecuperando(true)}>Tenho código de recuperação</button>}
        <footer>Acesso exclusivo a agentes autorizados.</footer>
      </section>
    </main>
  )
}
