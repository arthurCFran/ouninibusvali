// CalendarioMensal: calendário de 42 células inspirado no protótipo Figma.
// datasViagens: destaca os dias com transporte; datasReservadas: confirmações.
// toISO(): constrói YYYY-MM-DD no fuso local sem UTC acidental.
// Importações principais: ../styles/design, react, react-native.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, ui } from '../styles/design';

export function toISO(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

const dias = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function CalendarioMensal({ selecionado, selecionar, datasViagens = [], datasReservadas = [] }: {
  selecionado: string; selecionar: (dia: string) => void;
  datasViagens?: string[]; datasReservadas?: string[];
}) {
  const [mes, setMes] = useState(() => {
    const [ano, numMes] = selecionado.split('-').map(Number);
    return new Date(ano, numMes - 1, 1, 12);
  });
  const celulas = useMemo(() => {
    const inicio = new Date(mes.getFullYear(), mes.getMonth(), 1, 12);
    const desloc = (inicio.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(inicio); d.setDate(i - desloc + 1);
      return { chave: toISO(d), numero: d.getDate(), doMes: d.getMonth() === mes.getMonth() };
    });
  }, [mes]);
  function navegar(delta: number) {
    setMes(new Date(mes.getFullYear(), mes.getMonth() + delta, 1, 12));
  }
  return <View style={ui.card}>
    <View style={ui.linha}>
      <Text style={s.titulo}>{meses[mes.getMonth()]} {mes.getFullYear()}</Text>
      <View style={s.acoes}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" style={s.seta} onPress={() => navegar(-1)}><Text style={s.setaTexto}>‹</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mês seguinte" style={s.seta} onPress={() => navegar(1)}><Text style={s.setaTexto}>›</Text></Pressable>
      </View>
    </View>
    <View style={s.grade}>{dias.map((dia, i) => <View key={i} style={s.celula}><Text style={[s.diaSemana, i === 6 && { color: cores.amarelo }]}>{dia}</Text></View>)}
      {celulas.map(c => {
        const ativo = selecionado === c.chave;
        const viagem = datasViagens.includes(c.chave);
        const reservado = datasReservadas.includes(c.chave);
        return <Pressable key={c.chave} accessibilityRole="button" accessibilityLabel={`Selecionar ${c.chave}`}
          onPress={() => { selecionar(c.chave); if (!c.doMes) setMes(new Date(`${c.chave}T12:00:00`)); }}
          style={[s.celula, s.dia, ativo && s.ativo]}>
          <Text style={[s.numero, !c.doMes && { color: '#686874' }, ativo && { color: '#111' }]}>{c.numero}</Text>
          {(viagem || reservado) && <View style={[s.marcador, { backgroundColor: reservado ? cores.verde : cores.amarelo }, ativo && { backgroundColor: '#222' }]}/>}
        </Pressable>;
      })}</View>
    <View style={[ui.linha, { justifyContent: 'flex-start', gap: 15, marginTop: 12 }]}>
      <Text style={ui.pequeno}>● Aula/viagem</Text><Text style={[ui.pequeno, { color: cores.verde }]}>● Reservado</Text>
    </View>
  </View>;
}

const s = StyleSheet.create({
  titulo: { fontSize: 17, fontWeight: '800', color: cores.texto },
  acoes: { flexDirection: 'row', gap: 7 },
  seta: { backgroundColor: cores.superficie2, borderRadius: 8, paddingHorizontal: 13, paddingVertical: 4 },
  setaTexto: { color: cores.texto, fontSize: 22, fontWeight: '700' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 },
  celula: { width: '14.2857%', alignItems: 'center', justifyContent: 'center', height: 39 },
  dia: { borderRadius: 25 }, ativo: { backgroundColor: cores.amarelo },
  numero: { color: '#e6e6e9', fontSize: 13, fontWeight: '700' },
  diaSemana: { color: cores.cinza, fontSize: 11, fontWeight: '800' },
  marcador: { width: 4, height: 4, borderRadius: 4, marginTop: 4 },
});
