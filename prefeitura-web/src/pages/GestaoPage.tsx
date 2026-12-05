// GestaoPage: oferece formulários de motoristas, agentes, rotas, ônibus e viagens.
// ExtrasPage: analisa exceções acadêmicas com comprovante autenticado.

// Importações principais: ../services/gestaoService, ../services/api, ../components/ParadasEditor, ../types/usuario.
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  apiGestao, abrirPdf,
  type Extra, type Funcionario, type Onibus, type Rota, type Viagem,
} from '../services/gestaoService'
import { descricaoErro } from '../services/api'
import { ParadasEditor } from '../components/ParadasEditor'
import type { Pagina } from '../types/usuario'

type Props = { token: string; pagina: Pagina; supervisor: boolean; onVoltar: () => void }

const funcionariosPagina = (pagina: Pagina) => pagina === 'motoristas' || pagina === 'agentes'

// Textos de orientação para o funcionário, sem detalhes de implementação.
const descricoes: Record<string, string> = {
  motoristas: 'Cadastre motoristas e gerencie seus acessos.',
  agentes: 'Gerencie os agentes autorizados da prefeitura.',
  rotas: 'Organize os trajetos e seus pontos de coleta.',
  onibus: 'Cadastre veículos e confira suas capacidades.',
  viagens: 'Defina horários, veículos e motoristas das viagens.',
  excecoes: 'Analise pedidos de transporte fora da programação habitual.',
}

const nomes: Record<string, string> = {
  motoristas: 'Motoristas', agentes: 'Agentes da prefeitura', rotas: 'Rotas',
  onibus: 'Ônibus', viagens: 'Viagens', excecoes: 'Solicitações extraordinárias',
}

function DataHora({ valor }: { valor: string }) {
  return <time dateTime={valor}>{new Date(valor).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</time>
}

export function GestaoPage({ token, pagina, supervisor, onVoltar }: Props) {
  const [itens, setItens] = useState<Array<Funcionario | Rota | Onibus | Viagem | Extra>>([])
  const [rotas, setRotas] = useState<Rota[]>([])
  const [onibus, setOnibus] = useState<Onibus[]>([])
  const [motoristas, setMotoristas] = useState<Funcionario[]>([])
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [pdf, setPdf] = useState<string | null>(null)
  const [pdfConsultados, setPdfConsultados] = useState<number[]>([])
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [matricula, setMatricula] = useState('')
  const [senha, setSenha] = useState('')
  const [origem, setOrigem] = useState('')
  const [destino, setDestino] = useState('')
  const [placa, setPlaca] = useState('')
  const [capacidade, setCapacidade] = useState('40')
  const [rotaId, setRotaId] = useState('')
  const [onibusId, setOnibusId] = useState('')
  const [motoristaId, setMotoristaId] = useState('')
  const [partida, setPartida] = useState('')
  const [turno, setTurno] = useState<'matutino'|'noturno'>('noturno')
  // rotaParadas: identifica a rota cujo itinerário está em edição.
  const [rotaParadas, setRotaParadas] = useState<Rota | null>(null)

  async function carregar() {
    if (pagina === 'inicio' || pagina === 'estudantes') return
    setCarregando(true); setErro('')
    try {
      const caminho = pagina === 'excecoes' ? '/prefeitura/solicitacoes-extras' : `/prefeitura/${pagina}`
      const lista = await apiGestao<Array<Funcionario | Rota | Onibus | Viagem | Extra>>(token, caminho)
      setItens(lista)
      if (pagina === 'viagens') {
        const [rs, bs, ms] = await Promise.all([
          apiGestao<Rota[]>(token, '/prefeitura/rotas'),
          apiGestao<Onibus[]>(token, '/prefeitura/onibus'),
          apiGestao<Funcionario[]>(token, '/prefeitura/motoristas'),
        ])
        setRotas(rs); setOnibus(bs); setMotoristas(ms)
      }
    } catch (error) { setErro(descricaoErro(error, 'Não foi possível carregar.')) }
    finally { setCarregando(false) }
  }

  useEffect(() => { void carregar() /* Atualiza ao entrar na área. */ }, [pagina, token])
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf) }, [pdf])

  // Conferência local para orientar o usuário antes da validação no servidor.
  function cpfValido(numero: string): boolean {
    if (!/^\d{11}$/.test(numero) || /^(\d)\1{10}$/.test(numero)) return false
    const digitos = numero.split('').map(Number)
    for (let indice = 9; indice <= 10; indice++) {
      const peso = indice + 1
      const soma = digitos.slice(0, indice).reduce((total, digito, i) => total + digito * (peso - i), 0)
      const verificador = (soma * 10) % 11
      if ((verificador === 10 ? 0 : verificador) !== digitos[indice]) return false
    }
    return true
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setErro(''); setMensagem(''); setSalvando(true)
    try {
      if (funcionariosPagina(pagina) && editandoId === null && !cpfValido(cpf)) {
        throw new Error('CPF inválido. Confira os 11 dígitos informados.')
      }
      let dados: object = {}
      if (pagina === 'motoristas' || pagina === 'agentes') {
        dados = editandoId !== null
          ? { nome: nome.trim(), email: email.trim().toLowerCase(), matricula_funcional: matricula.trim() }
          : { nome: nome.trim(), email: email.trim().toLowerCase(), cpf, matricula_funcional: matricula.trim(), senha }
      } else if (pagina === 'rotas') {
        dados = { nome: nome.trim(), origem: origem.trim(), destino: destino.trim() }
      } else if (pagina === 'onibus') {
        dados = { placa: placa.toUpperCase().replace(/[^A-Z0-9]/g, ''), capacidade: Number(capacidade) }
      } else if (pagina === 'viagens') {
        if (!partida) throw new Error('Informe a data e hora de partida.')
        dados = { rota_id: Number(rotaId), onibus_id: Number(onibusId), motorista_id: Number(motoristaId),
          partida: new Date(partida).toISOString(), turno, capacidade: Number(capacidade) }
      }
      if (editandoId !== null && pagina === 'viagens') {
        dados = { motorista_id: Number(motoristaId), partida: new Date(partida).toISOString(), turno, capacidade: Number(capacidade) }
      }
      const caminho = editandoId !== null && funcionariosPagina(pagina)
        ? `/prefeitura/funcionarios/${editandoId}`
        : editandoId !== null ? `/prefeitura/${pagina}/${editandoId}` : `/prefeitura/${pagina}`
      await apiGestao(token, caminho, editandoId !== null ? 'PATCH' : 'POST', dados)
      setMensagem(editandoId !== null ? 'Registro atualizado.' : 'Cadastro realizado com sucesso.')
      setEditandoId(null)
      setNome(''); setEmail(''); setCpf(''); setMatricula(''); setSenha('');
      setOrigem(''); setDestino(''); setPlaca(''); setPartida('')
      await carregar()
    } catch (error) { setErro(descricaoErro(error, 'Não foi possível salvar.')) }
    finally { setSalvando(false) }
  }

  function editar(item: Funcionario | Rota | Onibus | Viagem) {
    setMensagem(''); setErro(''); setEditandoId(item.id)
    if ('matricula_funcional' in item) {
      setNome(item.nome); setEmail(item.email); setMatricula(item.matricula_funcional); setCpf(''); setSenha('')
    } else if ('nome' in item) {
      setNome(item.nome); setOrigem(item.origem); setDestino(item.destino)
    } else if ('placa' in item && !('rota_id' in item)) {
      setPlaca(item.placa); setCapacidade(String(item.capacidade))
    } else if ('rota_id' in item) {
      setRotaId(String(item.rota_id)); setOnibusId(String(item.onibus_id))
      setMotoristaId(String(item.motorista_id ?? ''))
      const d = new Date(item.partida)
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      setPartida(local.toISOString().slice(0, 16))
      setCapacidade(String(item.capacidade))
      setTurno(item.turno || 'noturno')
    }
  }

  async function visualizarExtra(id: number) {
    setErro('')
    try { setPdf(await abrirPdf(token, `/prefeitura/solicitacoes-extras/${id}/comprovante`));
      setPdfConsultados(atual => atual.includes(id) ? atual : [...atual, id]) }
    catch (error) { setErro(descricaoErro(error, 'Erro ao consultar comprovante.')) }
  }

  // alternarStatus(): preserva viagens atribuídas; backend bloqueia desativação insegura.
  async function alternarStatus(funcionario: Funcionario) {
    const novo = funcionario.status === 'aprovado' ? 'inativo' : 'aprovado'
    if (!window.confirm(`Deseja ${novo === 'inativo' ? 'desativar' : 'reativar'} ${funcionario.nome}?`)) return
    setSalvando(true); setErro('')
    try {
      await apiGestao(token, `/prefeitura/funcionarios/${funcionario.id}`, 'PATCH', { status: novo })
      setMensagem('Situação do funcionário atualizada.'); await carregar()
    } catch (e) { setErro(descricaoErro(e, 'Não foi possível atualizar o funcionário.')) }
    finally { setSalvando(false) }
  }

  async function alternarSupervisor(funcionario: Funcionario) {
    if (!window.confirm(`Deseja ${funcionario.supervisor ? 'remover' : 'conceder'} nível supervisor a ${funcionario.nome}?`)) return
    setSalvando(true)
    try {
      await apiGestao(token, `/prefeitura/agentes/${funcionario.id}/supervisor`, 'PATCH', { supervisor: !funcionario.supervisor })
      setMensagem('Permissão atualizada.')
      await carregar()
    } catch (error) { setErro(descricaoErro(error, 'Não foi possível alterar permissão.')) }
    finally { setSalvando(false) }
  }

  async function analisarExtra(id: number, status: 'aprovado' | 'rejeitado') {
    if (!pdfConsultados.includes(id)) { setErro('Abra o comprovante antes de analisar a solicitação.'); return }
    if (!window.confirm(`Deseja ${status === 'aprovado' ? 'aprovar' : 'rejeitar'} esta solicitação?`)) return
    setErro(''); setSalvando(true)
    try {
      await apiGestao(token, `/prefeitura/solicitacoes-extras/${id}/status`, 'PATCH', { status })
      setMensagem(`Solicitação ${status}.`)
      setPdfConsultados(atual => atual.filter(x => x !== id))
      await carregar()
    } catch (error) { setErro(descricaoErro(error, 'Não foi possível analisar.')) }
    finally { setSalvando(false) }
  }

  if (pagina === 'inicio' || pagina === 'estudantes') return null
  const funcionarios = pagina === 'motoristas' || pagina === 'agentes'
  const podeCadastrar = pagina !== 'excecoes' && (pagina !== 'agentes' || supervisor)

  return <>
    <button type="button" className="voltar" onClick={onVoltar}>← Voltar ao painel</button>
    <div className="titulo-secao">
      <div><span className="etiqueta">Gestão do transporte</span><h1>{nomes[pagina]}</h1>
        <p>{descricoes[pagina]}</p></div>
      <button className="botao-atualizar" onClick={() => void carregar()} disabled={carregando}>Atualizar</button>
    </div>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {mensagem && <p className="alerta sucesso" role="status">{mensagem}</p>}
    {podeCadastrar && <form className="gestao-form" onSubmit={evento => void salvar(evento)}>
      <h2>{editandoId !== null ? `Editar registro #${editandoId}` : 'Novo cadastro'}</h2>
      {funcionarios && <>
        <label>Nome completo<input required minLength={3} value={nome} onChange={e => setNome(e.target.value)}/></label>
        <label>E-mail<input required type="email" value={email} onChange={e => setEmail(e.target.value)}/></label>
        {editandoId === null && <label>CPF (11 dígitos)<input required inputMode="numeric" pattern="[0-9]{11}" maxLength={11} value={cpf} onChange={e => setCpf(e.target.value.replace(/\D/g,''))}/></label>}
        <label>Matrícula funcional<input required maxLength={30} value={matricula} onChange={e => setMatricula(e.target.value)}/></label>
        {editandoId === null && <label>Senha temporária<input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={senha} onChange={e => setSenha(e.target.value)}/></label>}
      </>}
      {pagina === 'rotas' && <>
        <label>Nome da rota<input required minLength={3} value={nome} onChange={e => setNome(e.target.value)}/></label>
        <label>Origem<input required value={origem} onChange={e => setOrigem(e.target.value)}/></label>
        <label>Destino<input required value={destino} onChange={e => setDestino(e.target.value)}/></label>
      </>}
      {pagina === 'onibus' && <>
        <label>Placa (7 caracteres)<input required minLength={7} maxLength={7} value={placa} onChange={e => setPlaca(e.target.value.toUpperCase())}/></label>
        <label>Capacidade<input required type="number" min={1} max={100} value={capacidade} onChange={e => setCapacidade(e.target.value)}/></label>
      </>}
      {pagina === 'viagens' && <>
        <label>Rota<select required disabled={editandoId !== null} value={rotaId} onChange={e => setRotaId(e.target.value)}><option value="">Selecione</option>{rotas.map(r => <option value={r.id} key={r.id}>{r.nome}</option>)}</select></label>
        <label>Ônibus<select required disabled={editandoId !== null} value={onibusId} onChange={e => setOnibusId(e.target.value)}><option value="">Selecione</option>{onibus.map(b => <option value={b.id} key={b.id}>{b.placa} · {b.capacidade} lugares</option>)}</select></label>
        <label>Motorista<select required value={motoristaId} onChange={e => setMotoristaId(e.target.value)}><option value="">Selecione</option>{motoristas.map(m => <option value={m.id} key={m.id}>{m.nome}</option>)}</select></label>
        <label>Turno<select required value={turno} onChange={e => setTurno(e.target.value as 'matutino'|'noturno')}>
          <option value="matutino">Matutino</option><option value="noturno">Noturno</option></select></label>
        <label>Partida<input required type="datetime-local" value={partida} onChange={e => setPartida(e.target.value)}/></label>
        <label>Vagas disponíveis<input required type="number" min={1} max={100} value={capacidade} onChange={e => setCapacidade(e.target.value)}/></label>
      </>}
      <button className="salvar-gestao" disabled={salvando}>{salvando ? 'Salvando...' : editandoId !== null ? 'Salvar alterações' : 'Cadastrar'}</button>
      {editandoId !== null && <button type="button" className="botao-atualizar" onClick={() => setEditandoId(null)}>Cancelar edição</button>}
    </form>}
    {pagina === 'agentes' && !supervisor && <p className="estado-lista">A criação de agentes está disponível apenas para supervisores da prefeitura.</p>}
    <div className="gestao-lista">
      {carregando ? <p className="estado-lista">Carregando...</p> : itens.length === 0 ? <p className="estado-lista">Nenhum registro encontrado.</p> : itens.map((item, i) => {
        if (pagina === 'excecoes') {
          const e = item as Extra
          return <article key={e.id} className="gestao-item"><div><h3>Solicitação #{e.id}</h3><p>{e.aluno_nome ?? `Aluno #${e.aluno_id}`} · {e.rota_nome ?? `Viagem #${e.viagem_id}`}</p><p>{e.motivo}</p></div>
            <div className="gestao-acoes"><button onClick={() => void visualizarExtra(e.id)}>Visualizar PDF</button>
              <button disabled={salvando || !pdfConsultados.includes(e.id)} onClick={() => void analisarExtra(e.id, 'aprovado')}>Aprovar</button>
              <button disabled={salvando || !pdfConsultados.includes(e.id)} onClick={() => void analisarExtra(e.id, 'rejeitado')}>Rejeitar</button></div></article>
        }
        if (funcionarios) {
          const f = item as Funcionario
          return <article key={f.id} className="gestao-item"><h3>#{f.id} · {f.nome}</h3><p>{f.email} · Matrícula funcional: {f.matricula_funcional}</p><small>{f.status}{f.supervisor ? ' · Supervisor' : ''}</small>
            <div className="gestao-acoes"><button disabled={salvando || (pagina === 'agentes' && !supervisor)} onClick={() => editar(f)}>Editar</button>
              <button disabled={salvando || (pagina === 'agentes' && !supervisor)} onClick={() => void alternarStatus(f)}>
                {f.status === 'aprovado' ? 'Desativar' : 'Reativar'}</button></div>
            {pagina === 'agentes' && supervisor && <div className="gestao-acoes"><button disabled={salvando}
              onClick={() => void alternarSupervisor(f)}>{f.supervisor ? 'Remover supervisor' : 'Promover a supervisor'}</button></div>}
          </article>
        }
        if (pagina === 'rotas') { const r = item as Rota; return <article key={r.id} className="gestao-item"><h3>{r.nome}</h3><p>{r.origem} → {r.destino}</p><div className="gestao-acoes"><button onClick={() => editar(r)}>Editar rota</button>
          <button onClick={() => setRotaParadas(r)}>Gerenciar paradas</button></div></article> }
        if (pagina === 'onibus') { const b = item as Onibus; return <article key={b.id} className="gestao-item"><h3>{b.placa}</h3><p>Capacidade: {b.capacidade} lugares</p><div className="gestao-acoes"><button onClick={() => editar(b)}>Editar ônibus</button></div></article> }
        const v = item as Viagem
        return <article key={`${v.id}-${i}`} className="gestao-item"><h3>{v.rota_nome}</h3><p><DataHora valor={v.partida}/> · {v.motorista_nome}</p>
          <p>{v.placa} · {v.ocupacao}/{v.capacidade} vagas · Turno: {v.turno || 'a definir'} · {v.status.replace('_', ' ')}</p>
          {v.status === 'agendada' && <div className="gestao-acoes"><button onClick={() => editar(v)}>Editar viagem</button></div>}</article>
      })}
    </div>
    {pagina === 'rotas' && rotaParadas && <ParadasEditor token={token} rotaId={rotaParadas.id}
      nomeRota={rotaParadas.nome} onFechar={() => setRotaParadas(null)}/>}
    {pdf && <div className="modal-fundo" onMouseDown={() => setPdf(null)}>
      <section className="modal-pdf" role="dialog" aria-modal="true" aria-label="Comprovante de exceção" onMouseDown={e => e.stopPropagation()}>
        <header className="modal-cabecalho"><h2>Comprovante de exceção</h2><button onClick={() => setPdf(null)}>Fechar</button></header>
        <iframe title="Comprovante PDF" className="visualizador-pdf" src={pdf}/>
      </section></div>}
  </>
}
