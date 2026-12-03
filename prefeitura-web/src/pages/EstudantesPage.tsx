// EstudantesPage: aprova cadastros e consulta o histórico por status.
// AlunoCard vem de components; listarPorStatus vem de services/estudantesService.
// O hook usePrefeitura continua controlando decisões, PDF e permissões.
// Importações principais: ../hooks/usePrefeitura, ../types/usuario, ../components/AlunoCard, ../components/GradeEditor.
import { useEffect, useState } from 'react'
import type { PrefeituraController } from '../hooks/usePrefeitura'
import type { Usuario } from '../types/usuario'
import { AlunoCard } from '../components/AlunoCard'
import { GradeEditor } from '../components/GradeEditor'
import { listarPorStatus } from '../services/estudantesService'
import { descricaoErro } from '../services/api'

type Filtro = 'pendente' | 'aprovado' | 'rejeitado'
const filtros: { valor: Filtro; titulo: string }[] = [
  { valor: 'pendente', titulo: 'Pendentes' },
  { valor: 'aprovado', titulo: 'Aprovados' },
  { valor: 'rejeitado', titulo: 'Rejeitados' },
]

export function EstudantesPage({ controller }: { controller: PrefeituraController }) {
  const { token, alunos, erro, mensagem, carregandoAlunos, falhaLista, carregandoPdf,
    analisandoId, comprovantesConsultados, carregarAlunos, visualizarComprovante,
    analisarAluno, abrirPagina } = controller
  const [filtro, setFiltro] = useState<Filtro>('pendente')
  const [alunoGrade, setAlunoGrade] = useState<Usuario | null>(null)
  const [pesquisa, setPesquisa] = useState('')
  const [historico, setHistorico] = useState<Usuario[]>([])
  const [erroHistorico, setErroHistorico] = useState('')
  const [carregandoHistorico, setCarregandoHistorico] = useState(false)

  // carregarHistorico(): consulta uma lista de aprovados ou rejeitados no backend.
  async function carregarHistorico(status: 'aprovado' | 'rejeitado') {
    if (!token) return
    setCarregandoHistorico(true); setErroHistorico('')
    try { setHistorico(await listarPorStatus(token, status)) }
    catch (e) { setErroHistorico(descricaoErro(e, 'Não foi possível consultar os estudantes.')) }
    finally { setCarregandoHistorico(false) }
  }
  useEffect(() => {
    if (filtro !== 'pendente') void carregarHistorico(filtro)
  }, [filtro, token])

  const lista = (filtro === 'pendente' ? alunos : historico).filter(aluno => {
    const termo = pesquisa.trim().toLowerCase()
    return !termo || [aluno.nome, aluno.email, aluno.matricula_academica ?? '']
      .some(campo => campo.toLowerCase().includes(termo))
  })
  const carregandoLista = filtro === 'pendente' ? carregandoAlunos : carregandoHistorico

  return <>
    <button className="voltar" onClick={() => abrirPagina('inicio')}>← Voltar ao painel</button>
    <div className="titulo-secao">
      <div><span className="etiqueta">GERENCIAMENTO DE MATRÍCULAS</span>
        <h1>Estudantes</h1><p>Analise documentos e consulte a situação dos cadastros.</p></div>
      <button className="botao-atualizar" disabled={carregandoLista || analisandoId !== null}
        onClick={() => { if (!token) return; if (filtro === 'pendente') void carregarAlunos(token)
          else void carregarHistorico(filtro) }}>Atualizar lista</button>
    </div>
    <div className="filtros-alunos" role="tablist">
      {filtros.map(item => <button key={item.valor} type="button" role="tab"
        aria-selected={filtro === item.valor}
        className={filtro === item.valor ? 'filtro-ativo' : ''}
        onClick={() => setFiltro(item.valor)}>{item.titulo}</button>)}
    </div>
    <label className="busca-alunos">Buscar por nome, e-mail ou matrícula acadêmica
      <input type="search" placeholder="Buscar estudante..." value={pesquisa}
        onChange={e => setPesquisa(e.target.value)}/></label>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {erroHistorico && <p className="alerta erro" role="alert">{erroHistorico}</p>}
    {mensagem && <p className="alerta sucesso" role="status">{mensagem}</p>}
    {carregandoLista ? <div className="estado-lista">Carregando estudantes...</div>
      : (filtro === 'pendente' && falhaLista) ? <div className="estado-lista">A consulta falhou. Tente atualizar.</div>
      : lista.length === 0 ? <div className="estado-lista">Nenhum estudante encontrado.</div> :
      <div className="lista-alunos">{lista.map(aluno => filtro === 'pendente' ? <AlunoCard key={aluno.id} aluno={aluno}
        carregandoPdf={carregandoPdf} analisandoId={analisandoId} carregandoAlunos={carregandoAlunos}
        comprovanteConsultado={comprovantesConsultados.includes(aluno.id)}
        onVisualizar={usuario => void visualizarComprovante(usuario)}
        onAnalisar={(usuario, decisao) => void analisarAluno(usuario, decisao)}/>
        : <article className="aluno-card" key={aluno.id}>
          <div className="aluno-topo"><div><h2>#{aluno.id} · {aluno.nome}</h2><p>{aluno.email}</p></div>
            <span className={aluno.status === 'aprovado' ? 'status-aprovado' : 'status-rejeitado'}>
              {aluno.status === 'aprovado' ? 'Aprovado' : 'Rejeitado'}</span></div>
          <div className="dados-aluno"><div><small>Matrícula acadêmica</small>
            <strong>{aluno.matricula_academica || 'Não informada'}</strong></div></div>
          <div className="acoes-aluno"><button className="botao-comprovante"
            onClick={() => void visualizarComprovante(aluno)} disabled={carregandoPdf !== null}>
            {carregandoPdf === aluno.id ? 'Carregando...' : 'Consultar comprovante'}</button>
            {aluno.status === 'aprovado' && <button type="button" className="botao-grade" onClick={() => setAlunoGrade(aluno)}>Definir grade e turnos</button>}</div>
        </article>)}</div>}
    {alunoGrade && token && <GradeEditor aluno={alunoGrade} token={token} onFechar={() => setAlunoGrade(null)}/>}
  </>
}
