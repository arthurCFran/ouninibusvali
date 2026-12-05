// RelatoriosPage: mostra ocupação, faltas e cancelamentos voluntários sem CPFs.
// apiGestao (services/gestaoService) busca agregados no endpoint protegido.

// Importações principais: ../services/gestaoService, ../services/api, ../services/exportarRelatorio, react.
import { useState } from 'react'
import { apiGestao } from '../services/gestaoService'
import { descricaoErro } from '../services/api'
import { dataCivilPrefeitura } from '../utils/dataCivilPrefeitura'
import { exportarRelatorioCSV } from '../services/exportarRelatorio'

type Linha = { viagem_id: number; data: string; turno: string; status: string; capacidade: number; reservas: number; embarques: number; faltas: number; cancelamentos_alunos: number }
type Resumo = { inicio: string; fim: string; viagens: number; canceladas: number; concluidas: number;
  reservas: number; embarques: number; faltas: number; cancelamentos_alunos: number; itens: Linha[] }
export function RelatoriosPage({ token, onVoltar }: { token: string; onVoltar: () => void }) {
  const [inicio, setInicio] = useState(dataCivilPrefeitura)
  const [fim, setFim] = useState(dataCivilPrefeitura)
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function consultar() {
    setOcupado(true); setErro('')
    try { setResumo(await apiGestao<Resumo>(token,
      `/prefeitura/relatorios/operacao?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}`)) }
    catch (e) { setErro(descricaoErro(e,'Erro ao gerar relatório.')) }
    finally { setOcupado(false) }
  }
  return <>
    <button className="voltar" onClick={onVoltar}>← Voltar ao painel</button>
    <span className="etiqueta">INDICADORES</span><h1>Relatório de transporte</h1>
    <p>Reservas, embarques, faltas e cancelamentos consolidados por período.</p>
    <div className="gestao-form form-grade">
      <label>Início<input type="date" value={inicio} onChange={e => setInicio(e.target.value)}/></label>
      <label>Fim<input type="date" value={fim} onChange={e => setFim(e.target.value)}/></label>
      <button className="salvar-gestao" disabled={ocupado} onClick={() => void consultar()}>Gerar relatório</button>
    </div>
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {resumo && <>
      <button type="button" className="botao-atualizar" onClick={() => exportarRelatorioCSV(resumo.itens, resumo.inicio, resumo.fim)}>Exportar CSV para Excel</button>
      <div className="indicadores">
        {([['Viagens', resumo.viagens],['Concluídas', resumo.concluidas],['Canceladas',resumo.canceladas],
          ['Reservas',resumo.reservas],['Embarques',resumo.embarques],['Faltas',resumo.faltas],
          ['Reservas canceladas por alunos',resumo.cancelamentos_alunos]] as const).map(
            ([titulo,valor]) => <article key={titulo}><strong>{valor}</strong><span>{titulo}</span></article>)}
      </div>
      <div className="relatorio-tabela"><table><thead><tr><th>Viagem</th><th>Data</th><th>Turno</th>
        <th>Status</th><th>Ocupação</th><th>Embarques</th><th>Faltas</th><th>Cancelamentos dos alunos</th></tr></thead><tbody>
        {resumo.itens.map(l => <tr key={l.viagem_id}><td>#{l.viagem_id}</td><td>{l.data}</td><td>{l.turno}</td>
          <td>{l.status}</td><td>{l.reservas}/{l.capacidade}</td><td>{l.embarques}</td><td>{l.faltas}</td><td>{l.cancelamentos_alunos}</td></tr>)}
      </tbody></table></div>
    </>}
  </>
}
