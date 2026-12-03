// AvisosPage: a prefeitura publica mensagens sem serviço de push.
// apiGestao (services/gestaoService) isola toda comunicação HTTP autenticada.

// Importações principais: ../services/gestaoService, ../services/api, react.
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { apiGestao } from '../services/gestaoService'
import { descricaoErro } from '../services/api'

type Aviso = { id: number; titulo: string; mensagem: string; publico: string; criado_em: string }
export function AvisosPage({ token, onVoltar }: { token: string; onVoltar: () => void }) {
  const [titulo, setTitulo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [publico, setPublico] = useState('todos')
  const [destinatario, setDestinatario] = useState('')
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function carregar() { try {setAvisos(await apiGestao<Aviso[]>(token, '/prefeitura/avisos'))}
    catch (e) {setErro(descricaoErro(e, 'Falha ao buscar avisos.'))} }
  useEffect(() => { void carregar() }, [token])
  async function publicar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setOcupado(true); setErro(''); setOk('')
    try {
      await apiGestao(token, '/prefeitura/avisos', 'POST', {
        titulo: titulo.trim(), mensagem: mensagem.trim(), publico,
        destinatario_id: destinatario.trim() ? Number(destinatario) : null,
      })
      setOk('Aviso publicado. Ele aparecerá no aplicativo na próxima atualização.'); setTitulo(''); setMensagem('');
      await carregar()
    } catch (e) { setErro(descricaoErro(e, 'Falha ao publicar aviso.')) }
    finally { setOcupado(false) }
  }
  return <>
    <button className="voltar" onClick={onVoltar}>← Voltar ao painel</button>
    <span className="etiqueta">COMUNICAÇÃO</span><h1>Avisos aos passageiros</h1>
    <p>Mensagens internas consultadas pelo aplicativo; não enviam notificações push.</p>
    {erro && <p className="alerta erro">{erro}</p>}{ok && <p className="alerta sucesso">{ok}</p>}
    <form className="gestao-form" onSubmit={e => void publicar(e)}>
      <label>Título<input minLength={3} maxLength={150} required value={titulo} onChange={e => setTitulo(e.target.value)}/></label>
      <label>Mensagem<textarea minLength={5} maxLength={1000} required rows={4} value={mensagem} onChange={e => setMensagem(e.target.value)}/></label>
      <label>Público<select value={publico} onChange={e => setPublico(e.target.value)}>
        <option value="todos">Todos</option><option value="aluno">Estudantes</option>
        <option value="motorista">Motoristas</option><option value="agente">Agentes</option></select></label>
      <label>ID de destinatário (opcional, para aviso individual)
        <input type="number" min={1} value={destinatario} onChange={e => setDestinatario(e.target.value)} placeholder="Em branco para todo o público"/></label>
      <button className="salvar-gestao" disabled={ocupado}>{ocupado ? 'Publicando...' : 'Publicar aviso'}</button>
    </form>
    <h2>Últimos avisos</h2>
    <div className="gestao-lista">{avisos.map(a => <article className="gestao-item" key={a.id}>
      <h3>{a.titulo}</h3><p>{a.mensagem}</p><small>{a.publico} · {new Date(a.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</small>
    </article>)}</div>
  </>
}
