// DashboardPage: oferece acesso às operações municipais do transporte.
// Importações principais: ../types/usuario, ../services/gestaoService, react.
import { useEffect, useState } from 'react'
import type { Pagina, Usuario } from '../types/usuario'
import { apiGestao, type Indicadores } from '../services/gestaoService'

type Props = { usuario: Usuario; token: string; onAbrirPagina: (pagina: Pagina) => void }
const cards: { pagina: Pagina; titulo: string; descricao: string }[] = [
  { pagina: 'estudantes', titulo: 'Estudantes', descricao: 'Analisar matrículas e documentos acadêmicos.' },
  { pagina: 'motoristas', titulo: 'Motoristas', descricao: 'Registrar motoristas com matrícula funcional.' },
  { pagina: 'agentes', titulo: 'Agentes', descricao: 'Gerenciar acessos administrativos.' },
  { pagina: 'rotas', titulo: 'Rotas', descricao: 'Cadastrar origem, destino e trajetos.' },
  { pagina: 'onibus', titulo: 'Ônibus', descricao: 'Cadastrar veículos e capacidade.' },
  { pagina: 'viagens', titulo: 'Viagens', descricao: 'Definir horários, ônibus e motoristas.' },
  { pagina: 'excecoes', titulo: 'Exceções', descricao: 'Analisar comprovantes para viagens fora da grade.' },
  { pagina: 'operacao', titulo: 'Programação', descricao: 'Gerar viagens recorrentes e cancelar partidas.' },
  { pagina: 'avisos', titulo: 'Avisos', descricao: 'Comunicação com alunos e motoristas.' },
  { pagina: 'presencas', titulo: 'Presenças', descricao: 'Consultar faltas e corrigir registros com auditoria.' },
  { pagina: 'relatorios', titulo: 'Relatórios', descricao: 'Embarques, faltas e ocupação por período.' },
  { pagina: 'conta', titulo: 'Segurança', descricao: 'Trocar senha ou gerar código temporário de recuperação.' },
]

export function DashboardPage({ usuario, token, onAbrirPagina }: Props) {
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null)
  useEffect(() => { void apiGestao<Indicadores>(token, '/prefeitura/indicadores')
    .then(setIndicadores).catch(() => setIndicadores(null)) }, [token])
  return <>
    <span className="etiqueta">Painel da Prefeitura</span>
    <h1>Bem-vindo, {usuario.nome}</h1>
    <p>Cadastros, itinerários e gestão do transporte universitário.</p>
    {indicadores && <div className="indicadores">
      <article><strong>{indicadores.alunos_pendentes}</strong><span>Estudantes pendentes</span></article>
      <article><strong>{indicadores.alunos_aprovados}</strong><span>Estudantes aprovados</span></article>
      <article><strong>{indicadores.viagens_agendadas}</strong><span>Viagens agendadas</span></article>
      <article><strong>{indicadores.reservas}</strong><span>Reservas ativas</span></article>
    </div>}
    <div className="opcoes">
      {cards.map((card, index) => <button key={card.pagina} className="opcao opcao-ativa" onClick={() => onAbrirPagina(card.pagina)}>
        <span>{String(index + 1).padStart(2, '0')}</span>
        <h2>{card.titulo}</h2><p>{card.descricao}</p><strong>Acessar →</strong>
      </button>)}
    </div>
  </>
}
