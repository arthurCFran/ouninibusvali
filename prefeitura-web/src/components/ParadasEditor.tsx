// ParadasEditor: cadastro, edição e exclusão de paradas intermediárias por rota.
// Origem das chamadas: apiGestao() em services/gestaoService.ts (JWT + JSON).
// A interface não altera origem e destino; a API preserva a ordem única por rota.

// Importações principais: ../services/gestaoService, ../services/api, react.
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { apiGestao } from '../services/gestaoService'
import { descricaoErro } from '../services/api'

export type Parada = {
  id: number; rota_id: number; ordem: number; nome: string; bairro: string | null
  minutos_apos_partida: number; latitude: number | null; longitude: number | null
}

type Props = { token: string; rotaId: number; nomeRota: string; onFechar: () => void }

export function ParadasEditor({ token, rotaId, nomeRota, onFechar }: Props) {
  const [paradas, setParadas] = useState<Parada[]>([])
  const [nome, setNome] = useState('')
  const [bairro, setBairro] = useState('')
  const [ordem, setOrdem] = useState('1')
  const [minutos, setMinutos] = useState('0')
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  // carregar(): lista paradas cadastradas no backend, ordenadas pela posição.
  async function carregar(): Promise<Parada[]> {
    try {
      const dados = await apiGestao<Parada[]>(token, `/transportes/rotas/${rotaId}/paradas`)
      setParadas(dados)
      return dados
    } catch (e) { setErro(descricaoErro(e, 'Falha ao carregar paradas.')); return [] }
  }
  useEffect(() => { void carregar() }, [token, rotaId])

  // limpar(): restaura o formulário sem alterar a lista já salva.
  function limpar() {
    setEditandoId(null); setNome(''); setBairro('')
    setOrdem(String(paradas.length + 1)); setMinutos('0')
  }

  // salvar(): encaminha os campos validados ao POST/PUT administrativo.
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (salvando) return
    setErro(''); setMensagem(''); setSalvando(true)
    try {
      const dados = { ordem: Number(ordem), nome: nome.trim(), bairro: bairro.trim() || null,
        minutos_apos_partida: Number(minutos) }
      if (editandoId !== null) {
        await apiGestao(token, `/prefeitura/rotas/${rotaId}/paradas/${editandoId}`, 'PUT', dados)
      } else {
        await apiGestao(token, `/prefeitura/rotas/${rotaId}/paradas`, 'POST', dados)
      }
      setMensagem(editandoId === null ? 'Parada cadastrada.' : 'Parada atualizada.')
      const atuais = await carregar(); limpar()
      setOrdem(String(Math.max(0, ...atuais.map(p => p.ordem)) + 1))
    } catch (e) { setErro(descricaoErro(e, 'Não foi possível salvar.')) }
    finally { setSalvando(false) }
  }

  function editar(parada: Parada) {
    setEditandoId(parada.id); setNome(parada.nome)
    setBairro(parada.bairro ?? ''); setOrdem(String(parada.ordem))
    setMinutos(String(parada.minutos_apos_partida))
    setErro(''); setMensagem('')
  }

  // excluir(): operação confirmada pelo agente; não apaga viagens.
  async function excluir(parada: Parada) {
    if (!window.confirm(`Remover parada "${parada.nome}"?`)) return
    setSalvando(true); setErro('')
    try {
      await apiGestao(token, `/prefeitura/rotas/${rotaId}/paradas/${parada.id}`, 'DELETE')
      setMensagem('Parada removida.'); await carregar(); limpar()
    } catch (e) { setErro(descricaoErro(e, 'Falha ao remover.')) }
    finally { setSalvando(false) }
  }

  return <section className="paradas-editor" aria-label={`Paradas da rota ${nomeRota}`}>
    <header className="paradas-topo">
      <div><span className="etiqueta">ITINERÁRIO</span><h2>{nomeRota}</h2>
        <p>Adicione os pontos intermediários entre origem e destino.</p></div>
      <button type="button" className="botao-atualizar" onClick={onFechar}>Fechar</button>
    </header>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {mensagem && <p className="alerta sucesso" role="status">{mensagem}</p>}
    <div className="lista-paradas">
      {paradas.length === 0 && <p className="estado-lista">Nenhuma parada intermediária cadastrada.</p>}
      {paradas.map(parada => <div className="parada-linha" key={parada.id}>
        <span className="parada-numero">{String(parada.ordem).padStart(2, '0')}</span>
        <div><strong>{parada.nome}</strong><small>{parada.bairro || 'Bairro não informado'} ·
          +{parada.minutos_apos_partida} min previstos após a partida</small></div>
        <div className="gestao-acoes"><button type="button" disabled={salvando} onClick={() => editar(parada)}>Editar</button>
          <button type="button" disabled={salvando} onClick={() => void excluir(parada)}>Excluir</button></div>
      </div>)}
    </div>
    <form className="gestao-form paradas-form" onSubmit={e => void salvar(e)}>
      <h2>{editandoId !== null ? 'Editar parada' : 'Adicionar parada'}</h2>
      <label>Nome do ponto<input required minLength={2} maxLength={150} value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex.: Terminal Centro" /></label>
      <label>Bairro<input maxLength={100} value={bairro} onChange={e => setBairro(e.target.value)} placeholder="Ex.: Centro" /></label>
      <label>Ordem no itinerário<input type="number" min={1} max={100} required value={ordem} onChange={e => setOrdem(e.target.value)} /></label>
      <label>Minutos após a partida<input type="number" min={0} max={600} required value={minutos} onChange={e => setMinutos(e.target.value)} /></label>
      <button type="submit" className="salvar-gestao" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar parada'}</button>
      {editandoId !== null && <button type="button" className="botao-atualizar" onClick={limpar}>Cancelar edição</button>}
    </form>
    <p className="gestao-nota">Os minutos são estimativas cadastrais, não previsão automática em tempo real.</p>
  </section>
}
