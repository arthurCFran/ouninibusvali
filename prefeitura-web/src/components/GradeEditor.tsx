// GradeEditor: a Prefeitura configura dias e turnos de transporte de um aluno.
// apiGestao é importada de services/gestaoService (requisições autenticadas).
// O componente recebe apenas aluno, token e ação de fechamento da tela administrativa.
// Importações principais: ../services/gestaoService, ../services/api, ../types/usuario, react.
import { useEffect, useState } from 'react'
import { apiGestao } from '../services/gestaoService'
import { descricaoErro } from '../services/api'
import type { Usuario } from '../types/usuario'

const dias = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
const turnos = [{id:'matutino',label:'Matutino'},{id:'noturno',label:'Noturno'}] as const
export type GradeItem = { dia_semana: number; turno: 'matutino' | 'noturno' }
type GradeResposta = { aluno_id: number; dias_turnos: GradeItem[]; grade_legacy_pendente?: boolean }

export function GradeEditor({aluno,token,onFechar}: {aluno: Usuario;token: string;onFechar:()=>void}) {
  const [pares,setPares] = useState<GradeItem[]>([])
  const [legado,setLegado] = useState(false)
  const [ocupado,setOcupado] = useState(true)
  const [erro,setErro] = useState('')
  const [mensagem,setMensagem] = useState('')

  // carregarGrade(): busca as autorizações já cadastradas pela Prefeitura.
  useEffect(()=>{ let ativo=true
    void apiGestao<GradeResposta>(token,`/prefeitura/alunos/${aluno.id}/grade`).then(d=>{
      if(ativo){setPares(d.dias_turnos);setLegado(Boolean(d.grade_legacy_pendente))}
    }).catch(e=>{if(ativo)setErro(descricaoErro(e,'Falha ao consultar grade.'))})
      .finally(()=>{if(ativo)setOcupado(false)})
    return ()=>{ativo=false}
  },[aluno.id,token])

  // alternar(): permite manhã e noite no mesmo dia, sem pares repetidos.
  function alternar(dia_semana:number,turno:GradeItem['turno']) {
    setPares(atual=>atual.some(x=>x.dia_semana===dia_semana && x.turno===turno)
      ? atual.filter(x=>x.dia_semana!==dia_semana || x.turno!==turno)
      : [...atual,{dia_semana,turno}])
  }

  // salvarGrade(): substitui a grade em transação no backend.
  async function salvarGrade(){setOcupado(true);setMensagem('');setErro('')
    try {
      const data=await apiGestao<GradeResposta>(token,`/prefeitura/alunos/${aluno.id}/grade`,'PUT',{
        dias_turnos:pares
      });setPares(data.dias_turnos);setLegado(false);setMensagem('Grade salva. O aluno poderá reservar nesses dias e turnos.')
    }catch(e){setErro(descricaoErro(e,'Não foi possível atualizar.'))}
    finally{setOcupado(false)}
  }
  return <section className="grade-editor" aria-label={`Grade semanal de ${aluno.nome}`}>
    <div className="grade-editor-topo"><div><span className="etiqueta">GRADE MUNICIPAL</span>
      <h2>{aluno.nome}</h2><p>Defina os dias de aula e o turno em que o ônibus passa.</p></div>
      <button type="button" className="botao-atualizar" onClick={onFechar}>Fechar</button></div>
    {legado && <p className="alerta erro">Existe uma grade anterior sem turno. Confira e salve a nova grade para liberar reservas.</p>}
    {erro && <p className="alerta erro" role="alert">{erro}</p>}
    {mensagem && <p className="alerta sucesso" role="status">{mensagem}</p>}
    <div className="grade-tabela"><div className="grade-linha grade-cabecalho"><strong>Dia da semana</strong>
      {turnos.map(t=><strong key={t.id}>{t.label}</strong>)}</div>
      {dias.map((dia,i)=><div className="grade-linha" key={dia}><strong>{dia}</strong>
        {turnos.map(t=>{const marcado=pares.some(x=>x.dia_semana===i && x.turno===t.id)
          return <label key={t.id} className={marcado?'grade-marcado':''}>
            <input type="checkbox" disabled={ocupado} checked={marcado} onChange={()=>alternar(i,t.id)}/>
            <span>{marcado?'Autorizado':'Sem aula'}</span></label>})}</div>)}
    </div>
    <p className="grade-observacao">O aluno apenas consulta esta grade. Sem integração externa com a UNIVALI ou prefeitura.</p>
    <button type="button" className="salvar-gestao" disabled={ocupado} onClick={()=>void salvarGrade()}>
      {ocupado?'Aguarde...':'Salvar grade do estudante'}</button>
  </section>
}
