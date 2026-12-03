// PresencasPage: consulta e retifica presença após o encerramento da viagem.
// apiGestao: importada de services/gestaoService, faz chamadas autenticadas à API.
// descricaoErro: importada de services/api, padroniza as mensagens ao operador.
// Segurança: somente supervisores podem retificar; o servidor também valida.

// Importações principais: ../services/api, ../services/gestaoService, react.
import { useCallback, useEffect, useState } from 'react'
import { descricaoErro } from '../services/api'
import { apiGestao, type Viagem } from '../services/gestaoService'

type Presenca = {
  reserva_id: number
  aluno_id: number
  nome: string
  matricula_academica: string | null
  status: 'embarcou' | 'faltou' | 'sem_registro'
}
type ListaPresencas = {
  viagem_id: number
  status_viagem: string
  passageiros: Presenca[]
}
type Correcao = {
  id: number
  reserva_id: number
  responsavel: string
  status_anterior: string
  status_novo: string
  motivo: string
  corrigida_em: string
}

const nomeStatus = (status: string): string => ({
  embarcou: 'Embarcou', faltou: 'Faltou', sem_registro: 'Sem registro',
}[status] ?? status)

export function PresencasPage({ token, supervisor, onVoltar }: {
  token: string
  supervisor: boolean
  onVoltar: () => void
}) {
  const [viagens, setViagens] = useState<Viagem[]>([])
  const [viagemId, setViagemId] = useState('')
  const [presencas, setPresencas] = useState<ListaPresencas | null>(null)
  const [historico, setHistorico] = useState<Correcao[]>([])
  const [corrigindo, setCorrigindo] = useState<number | null>(null)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)

  // carregarViagens(): lista apenas viagens concluídas, sem permitir alterar viagens em curso.
  useEffect(() => {
    void apiGestao<Viagem[]>(token, '/prefeitura/viagens')
      .then(resposta => setViagens(resposta.filter(v => v.status === 'concluida')))
      .catch(error => setErro(descricaoErro(error, 'Falha ao listar viagens.')))
  }, [token])

  // carregarPresencas(): mantém o painel sincronizado após uma correção.
  const carregarPresencas = useCallback(async (id: string) => {
    if (!id) {
      setPresencas(null)
      setHistorico([])
      return
    }
    setCarregando(true)
    setErro('')
    try {
      const pessoas = await apiGestao<ListaPresencas>(token, `/prefeitura/viagens/${id}/presencas`)
      setPresencas(pessoas)
      if (supervisor) {
        setHistorico(await apiGestao<Correcao[]>(token, `/prefeitura/viagens/${id}/correcoes`))
      }
    } catch (error) {
      setPresencas(null)
      setErro(descricaoErro(error, 'Falha ao buscar passageiros.'))
    } finally {
      setCarregando(false)
    }
  }, [token, supervisor])

  useEffect(() => { void carregarPresencas(viagemId) }, [viagemId, carregarPresencas])

  // corrigir(): exige justificativa, confirma a decisão e exibe a trilha de auditoria.
  async function corrigir(reserva: Presenca, status: 'embarcou' | 'faltou') {
    if (!supervisor || !viagemId || motivo.trim().length < 10) {
      setErro('Informe uma justificativa com pelo menos 10 caracteres.')
      return
    }
    if (!window.confirm(`Confirmar alteração de ${reserva.nome} para "${nomeStatus(status)}"?`)) return
    setCorrigindo(reserva.reserva_id)
    setErro('')
    setMensagem('')
    try {
      await apiGestao(token,
        `/prefeitura/viagens/${viagemId}/presencas/${reserva.reserva_id}`,
        'PATCH', { status, motivo: motivo.trim() })
      setMensagem(`Presença de ${reserva.nome} corrigida e registrada no histórico.`)
      setMotivo('')
      await carregarPresencas(viagemId)
    } catch (error) {
      setErro(descricaoErro(error, 'Falha ao retificar presença.'))
    } finally {
      setCorrigindo(null)
    }
  }

  return <>
    <button type="button" className="voltar" onClick={onVoltar}>← Voltar ao painel</button>
    <span className="etiqueta">AUDITORIA MUNICIPAL</span>
    <h1>Presenças e faltas</h1>
    <p>Consulte viagens concluídas. Retificações são permitidas somente a supervisores e ficam registradas com justificativa.</p>
    <div className="gestao-form">
      <label>Viagem concluída
        <select value={viagemId} onChange={event => { setViagemId(event.target.value); setMensagem(''); setErro('') }}>
          <option value="">Selecione uma viagem</option>
          {viagens.map(v => <option key={v.id} value={v.id}>#{v.id} — {v.rota_nome} — {new Date(v.partida).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</option>)}
        </select>
      </label>
      {viagemId && <button type="button" className="botao-atualizar" disabled={carregando} onClick={() => void carregarPresencas(viagemId)}>
        {carregando ? 'Consultando...' : 'Atualizar presenças'}
      </button>}
    </div>
    {erro && <p role="alert" className="alerta erro">{erro}</p>}
    {mensagem && <p role="status" className="alerta sucesso">{mensagem}</p>}
    {presencas && <>
      <h2>Passageiros ({presencas.passageiros.length})</h2>
      {supervisor && <div className="gestao-form">
        <label>Justificativa da retificação (obrigatória)
          <textarea rows={3} minLength={10} maxLength={300} value={motivo} onChange={event => setMotivo(event.target.value)} placeholder="Ex.: embarque confirmado posteriormente mediante conferência da lista." />
        </label>
      </div>}
      {!supervisor && <p className="estado-lista">Apenas supervisores podem alterar faltas ou embarques.</p>}
      <div className="gestao-lista">
        {presencas.passageiros.length === 0 && <p className="estado-lista">Nenhuma reserva nesta viagem.</p>}
        {presencas.passageiros.map(p => <article className="gestao-item" key={p.reserva_id}>
          <h3>{p.nome}</h3>
          <p>Matrícula acadêmica: {p.matricula_academica ?? '—'} · Reserva #{p.reserva_id}</p>
          <span className={p.status === 'faltou' ? 'status-rejeitado' : 'status-aprovado'}>{nomeStatus(p.status)}</span>
          {supervisor && <div className="gestao-acoes">
            <button type="button" disabled={corrigindo !== null || motivo.trim().length < 10 || p.status === 'embarcou'} onClick={() => void corrigir(p, 'embarcou')}>Corrigir para embarcou</button>
            <button type="button" disabled={corrigindo !== null || motivo.trim().length < 10 || p.status === 'faltou'} onClick={() => void corrigir(p, 'faltou')}>Corrigir para falta</button>
          </div>}
        </article>)}
      </div>
      {supervisor && <>
        <h2>Histórico de correções</h2>
        {historico.length === 0 && <p className="estado-lista">Nenhuma retificação registrada.</p>}
        <div className="gestao-lista">{historico.map(h => <article className="gestao-item" key={h.id}>
          <h3>Reserva #{h.reserva_id} · {nomeStatus(h.status_anterior)} → {nomeStatus(h.status_novo)}</h3>
          <p>{h.motivo}</p>
          <small>{h.responsavel} · {new Date(h.corrigida_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</small>
        </article>)}</div>
      </>}
    </>}
  </>
}
