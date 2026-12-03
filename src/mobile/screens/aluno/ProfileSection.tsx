// ProfileSection: dados do estudante, renovação do PDF e grade municipal somente leitura.
// selecionarArquivoPdf (services/pdfService) retorna bytes do documento local.
// enviarComprovante (services/alunoService) usa token JWT e API do Render.
// Grade é recebida do hook useAlunoTransporte; nenhuma escrita da grade ocorre aqui.
// Importações principais: ../../components/Interface, ../../services/pdfService, ../../services/alunoService, ../../styles/design.
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { BotaoAcao, Cartao, Etiqueta } from '../../components/Interface';
import { selecionarArquivoPdf } from '../../services/pdfService';
import { enviarComprovante } from '../../services/alunoService';
import { ui } from '../../styles/design';
import { SegurancaConta } from '../../components/SegurancaConta';
import type { Usuario } from '../../types/usuario';
import type { Grade } from '../../types/transporte';

const dias = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
export function ProfileSection({usuario,token,grade,atualizar,sair}:{
  usuario: Usuario;token:string;grade:Grade;atualizar:()=>Promise<void>;sair:()=>void;
}) {
  const [enviando,setEnviando]=useState(false);

  // renovar(): envia novo comprovante e reabre a análise municipal do cadastro.
  async function renovar(){if(enviando)return;setEnviando(true);
    try{const pdf=await selecionarArquivoPdf();if(!pdf)return;
      await enviarComprovante(token,pdf.conteudo);await atualizar();
      Alert.alert('PDF enviado','A prefeitura precisa aprovar o novo documento.');
    }catch(e){Alert.alert('Erro',e instanceof Error?e.message:'Falha ao enviar.');}
    finally{setEnviando(false)}
  }
  return <>
    <Text style={ui.legenda}>MEU PERFIL</Text><Text style={[ui.titulo,{marginTop:8}]}>{usuario.nome}</Text>
    <Text style={ui.subtitulo}>Sua situação acadêmica e grade municipal.</Text>
    <Cartao><View style={ui.linha}><Text style={ui.valor}>Situação do cadastro</Text>
      <Etiqueta texto={usuario.status.toUpperCase()} tom={usuario.status==='aprovado'?'verde':'amarelo'}/></View>
      <View style={ui.divisor}/>
      <Text style={ui.label}>MATRÍCULA ACADÊMICA</Text><Text style={ui.valor}>{usuario.matricula_academica||'Não informada'}</Text>
      <Text style={ui.label}>E-MAIL</Text><Text style={ui.valor}>{usuario.email}</Text>
      <Text style={ui.label}>COMPROVANTE VÁLIDO ATÉ</Text><Text style={ui.valor}>{usuario.comprovante_valido_ate || 'Aguardando avaliação'}</Text>
      <BotaoAcao titulo={enviando?'Enviando...':'Renovar comprovante PDF'} tipo="secundario" desabilitado={enviando} onPress={()=>void renovar()}/>
      <BotaoAcao titulo="Atualizar aprovação" tipo="secundario" onPress={()=>void atualizar()}/>
    </Cartao>
    <Text style={[ui.secao,{marginTop:25}]}>Grade de transporte definida pela prefeitura</Text>
    <Text style={ui.pequeno}>O transporte é realizado uma vez por turno (matutino e/ou noturno) em cada rota. A prefeitura confirma sua grade.</Text>
    <Cartao>{grade.dias_turnos.length===0?
      <Text style={ui.subtitulo}>Nenhum dia e turno autorizados. Peça à prefeitura para configurar sua grade.</Text>
      :grade.dias_turnos.map((g,i)=><View key={`${g.dia_semana}-${g.turno}-${i}`} style={[ui.linha,{marginVertical:7}]}>
        <Text style={ui.valor}>{dias[g.dia_semana]}</Text><Etiqueta texto={g.turno==='matutino'?'MATUTINO':'NOTURNO'} tom="amarelo"/></View>)}
    </Cartao>
    <SegurancaConta token={token} sair={sair}/>
    <BotaoAcao titulo="Sair da conta" tipo="perigo" onPress={sair}/>
  </>;
}
