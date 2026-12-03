// OperacaoPage: programa partidas recorrentes e cancela viagens agendadas.
// apiGestao (services/gestaoService) executa requisições JWT; nenhuma regra de banco fica aqui.
// prepararRecorrencia(): coleta dias/horário local; cancelar(): exige confirmação e motivo.

// Importações principais: ../services/gestaoService, ../services/api, react.
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { apiGestao, type Funcionario, type Onibus, type Rota, type Viagem } from '../services/gestaoService'
import { descricaoErro } from '../services/api'

const dias = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
// hoje(): usa a data civil da prefeitura, não a data UTC do navegador.
const hoje = () => {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const valor = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? ''
  return `${valor('year')}-${valor('month')}-${valor('day')}`
}

type Props = { token: string; onVoltar: () => void }
export function OperacaoPage({ token, onVoltar }: Props) {
  const [rotas, setRotas] = useState<Rota[]>([])
  const [onibus, setOnibus] = useState<Onibus[]>([])
  const [motoristas, setMotoristas] = useState<Funcionario[]>([])
  const [viagens, setViagens] = useState<Viagem[]>([])
  const [rotaId, setRotaId] = useState('')
  const [onibusId, setOnibusId] = useState('')
  const [motoristaId, setMotoristaId] = useState('')
  const [turno, setTurno] = useState<'matutino' | 'noturno'>('matutino')
  const [capacidade, setCapacidade] = useState('40')
  const [inicio, setInicio] = useState(hoje())
  const [fim, setFim] = useState(hoje())
  const [horario, setHorario] = useState('06:30')
  const [diasSelecionados, setDiasSelecionados] = useState<number[]>([0,1,2,3,4])
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)

  // carregar(): traz opções e viagens operacionais atualizadas.
  async function carregar() {
    try {
      const [r, o, m, v] = await Promise.all([
        apiGestao<Rota[]>(token, '/prefeitura/rotas'),
        apiGestao<Onibus[]>(token, '/prefeitura/onibus'),
        apiGestao<Funcionario[]>(token, '/prefeitura/motoristas'),
        apiGestao<Viagem[]>(token, '/prefeitura/viagens'),
      ])
      setRotas(r); setOnibus(o); setMotoristas(m.filter(item => item.status === 'aprovado')); setViagens(v)
    } catch (e) { setErro(descricaoErro(e, 'Falha ao carregar a programação.')) }
  }
  useEffect(() => { void carregar() }, [token])

  // prepararRecorrencia(): envia séries atômicas de até 63 dias ao backend.
  async function prepararRecorrencia(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro(''); setMensagem(''); setCarregando(true)
    try {
      const resposta = await apiGestao<{criadas: number}>(token, '/prefeitura/viagens/recorrentes', 'POST', {
        rota_id: Number(rotaId), onibus_id: Number(onibusId), motorista_id: Number(motoristaId),
        capacidade: Number(capacidade), turno, inicio, fim, horario, dias_semana: diasSelecionados,
      })
      setMensagem(`${resposta.criadas} viagens programadas com sucesso.`)
      await carregar()
    } catch (e) { setErro(descricaoErro(e, 'Não foi possível criar a programação.')) }
    finally { setCarregando(false) }
  }

  // cancelar(): conserva as reservas e envia avisos aos estudantes afetados.
  async function cancelar(v: Viagem) {
    const motivo = window.prompt(`Motivo para cancelar a viagem #${v.id} (${v.rota_nome})?`)
    if (motivo === null) return
    if (motivo.trim().length < 10) { setErro('Explique o motivo em pelo menos 10 caracteres.'); return }
    if (!window.confirm('Confirmar cancelamento? Os passageiros e o motorista serão avisados.')) return
    setCarregando(true); setErro(''); setMensagem('')
    try {
      await apiGestao(token, `/prefeitura/viagens/${v.id}/cancelar`, 'POST', { motivo: motivo.trim() })
      setMensagem(`Viagem #${v.id} cancelada; reservas preservadas no histórico.`)
      await carregar()
    } catch (e) { setErro(descricaoErro(e, 'Cancelamento não concluído.')) }
    finally { setCarregando(false) }
  }

  return <>
    <button className="voltar" onClick={onVoltar}>← Voltar ao painel</button>
    <span className="etiqueta">OPERAÇÃO MUNICIPAL</span><h1>Programação de viagens</h1>
    <p>Cadastre várias datas de uma vez. Conflitos impedem a criação de toda a série, sem viagens parciais.</p>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {mensagem && <p className="alerta sucesso" role="status">{mensagem}</p>}
    <form className="gestao-form" onSubmit={e => void prepararRecorrencia(e)}>
      <h2>Nova programação recorrente</h2>
      <div className="form-grade">
        <label>Rota<select required value={rotaId} onChange={e => setRotaId(e.target.value)}>
          <option value="">Selecione</option>{rotas.map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}</select></label>
        <label>Ônibus<select required value={onibusId} onChange={e => { setOnibusId(e.target.value); const b = onibus.find(b => b.id === Number(e.target.value)); if(b) setCapacidade(String(b.capacidade)) }}>
          <option value="">Selecione</option>{onibus.map(b => <option key={b.id} value={b.id}>{b.placa} · {b.capacidade} vagas</option>)}</select></label>
        <label>Motorista<select required value={motoristaId} onChange={e => setMotoristaId(e.target.value)}>
          <option value="">Selecione</option>{motoristas.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></label>
        <label>Turno<select value={turno} onChange={e => setTurno(e.target.value as 'matutino' | 'noturno')}>
          <option value="matutino">Matutino</option><option value="noturno">Noturno</option></select></label>
        <label>Início<input type="date" required value={inicio} onChange={e => setInicio(e.target.value)}/></label>
        <label>Fim<input type="date" required value={fim} onChange={e => setFim(e.target.value)}/></label>
        <label>Horário da partida (Brasília)<input type="time" required value={horario} onChange={e => setHorario(e.target.value)}/></label>
        <label>Vagas<input type="number" required min="1" max="100" value={capacidade} onChange={e => setCapacidade(e.target.value)}/></label>
      </div>
      <fieldset className="grupo-dias"><legend>Dias da semana</legend><div>
        {dias.map((dia, i) => <label key={dia}><input type="checkbox" checked={diasSelecionados.includes(i)}
          onChange={e => setDiasSelecionados(prev => e.target.checked ? [...prev, i] : prev.filter(x => x !== i))}/> {dia}</label>)}
      </div></fieldset>
      <button className="salvar-gestao" disabled={carregando || !diasSelecionados.length}>
        {carregando ? 'Processando...' : 'Criar programação'}</button>
    </form>
    <div className="titulo-secao"><h2>Viagens cadastradas</h2><button className="botao-atualizar" onClick={() => void carregar()}>Atualizar</button></div>
    <div className="gestao-lista">
      {viagens.length === 0 && <p className="estado-lista">Nenhuma viagem cadastrada.</p>}
      {viagens.map(v => <article className="gestao-item" key={v.id}>
        <div><h3>{v.rota_nome}</h3>
          <p>{new Date(v.partida).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} · {v.turno} · {v.motorista_nome}</p>
          <p>{v.ocupacao}/{v.capacidade} vagas · {v.status.replace('_', ' ')}</p>
          {v.motivo_cancelamento && <p className="alerta erro">Cancelada: {v.motivo_cancelamento}</p>}
        </div>
        {v.status === 'agendada' && <div className="gestao-acoes">
          <button className="botao-rejeitar" disabled={carregando} onClick={() => void cancelar(v)}>Cancelar viagem</button>
        </div>}
      </article>)}
    </div>
  </>
}
