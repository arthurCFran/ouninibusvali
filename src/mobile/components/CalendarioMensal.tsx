// Calendário acessível: o mês atual tem contraste pleno; dias adjacentes são discretos.
// Cada dia possui área de toque independente; marcadores distinguem viagem e reserva.
// toISO preserva o dia no fuso local e evita deslocamentos por UTC.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, ui } from '../styles/design';

export function toISO(data: Date): string {
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'),
    String(data.getDate()).padStart(2, '0')].join('-');
}

const dias = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function CalendarioMensal({ selecionado, selecionar, datasViagens = [], datasReservadas = [] }: {
  selecionado: string; selecionar: (dia: string) => void;
  datasViagens?: string[]; datasReservadas?: string[];
}) {
  const [mes, setMes] = useState(() => {
    const [ano, numero] = selecionado.split('-').map(Number);
    return new Date(ano, numero - 1, 1, 12);
  });
  const diasComViagem = useMemo(() => new Set(datasViagens), [datasViagens]);
  const diasReservados = useMemo(() => new Set(datasReservadas), [datasReservadas]);
  const celulas = useMemo(() => {
    const primeiro = new Date(mes.getFullYear(), mes.getMonth(), 1, 12);
    const deslocamento = (primeiro.getDay() + 6) % 7;
    const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    const linhas = Math.ceil((deslocamento + total) / 7);
    return Array.from({ length: linhas * 7 }, (_, i) => {
      const data = new Date(primeiro);
      data.setDate(i - deslocamento + 1);
      return { chave: toISO(data), numero: data.getDate(), doMes: data.getMonth() === mes.getMonth() };
    });
  }, [mes]);
  function navegar(delta: number) {
    setMes(new Date(mes.getFullYear(), mes.getMonth() + delta, 1, 12));
  }

  return <View style={[ui.card, s.cartao]}>
    <View style={s.cabecalho}>
      <View>
        <Text style={s.sobreTitulo}>SELECIONE UMA DATA</Text>
        <Text style={s.titulo}>{meses[mes.getMonth()]} <Text style={s.ano}>{mes.getFullYear()}</Text></Text>
      </View>
      <View style={s.acoes}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior"
          style={({ pressed }) => [s.seta, pressed && s.pressionado]} onPress={() => navegar(-1)}>
          <Text style={s.setaTexto}>‹</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mês seguinte"
          style={({ pressed }) => [s.seta, pressed && s.pressionado]} onPress={() => navegar(1)}>
          <Text style={s.setaTexto}>›</Text>
        </Pressable>
      </View>
    </View>
    <View style={s.grade}>
      {dias.map((dia, i) =>
        <View key={i} style={s.celulaSemana}>
          <Text style={[s.diaSemana, i >= 5 && s.fimSemana]}>{dia}</Text>
        </View>)}
      {celulas.map(c => {
        const ativo = selecionado === c.chave;
        const viagem = diasComViagem.has(c.chave);
        const reservado = diasReservados.has(c.chave);
        return <Pressable key={c.chave} accessibilityRole="button"
          accessibilityLabel={c.chave + (reservado ? ', reserva confirmada' : viagem ? ', viagem programada' : '')}
          accessibilityState={{ selected: ativo }}
          onPress={() => {
            selecionar(c.chave);
            if (!c.doMes) setMes(new Date(c.chave + 'T12:00:00'));
          }}
          style={({ pressed }) => [s.celula, pressed && s.pressionado]}>
          <View style={[s.dia, ativo && s.diaSelecionado]}>
            <Text allowFontScaling maxFontSizeMultiplier={1.3}
              style={[s.numero, !c.doMes && s.foraDoMes, ativo && s.numeroSelecionado]}>{c.numero}</Text>
          </View>
          <View style={s.indicadores}>
            {viagem && <View style={[s.ponto, { backgroundColor: ativo ? '#202734' : cores.azul }]}/>}
            {reservado && <View style={[s.ponto, { backgroundColor: ativo ? '#202734' : cores.verde }]}/>}
          </View>
        </Pressable>;
      })}
    </View>
    <View style={s.legenda}>
      <View style={s.itemLegenda}><View style={[s.pontoLegenda, { backgroundColor: cores.azul }]}/><Text style={s.textoLegenda}>Viagem</Text></View>
      <View style={s.itemLegenda}><View style={[s.pontoLegenda, { backgroundColor: cores.verde }]}/><Text style={s.textoLegenda}>Reservado</Text></View>
      <Text style={s.dica}>Toque em um dia</Text>
    </View>
  </View>;
}

const s = StyleSheet.create({
  cartao: { padding: 16, marginTop: 23, borderColor: cores.bordaSuave },
  cabecalho: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 17, paddingHorizontal: 3 },
  sobreTitulo: { fontSize: 10, letterSpacing: 1.5, color: cores.cinza, fontWeight: '800', marginBottom: 5 },
  titulo: { fontSize: 22, lineHeight: 29, fontWeight: '800', letterSpacing: -0.4, color: cores.texto, includeFontPadding: false },
  ano: { color: cores.cinzaClaro, fontWeight: '600' },
  acoes: { flexDirection: 'row', gap: 8 },
  seta: { height: 39, width: 39, borderRadius: 13, backgroundColor: cores.superficie2,
    borderWidth: 1, borderColor: cores.bordaSuave, justifyContent: 'center', alignItems: 'center' },
  setaTexto: { fontSize: 26, lineHeight: 31, fontWeight: '500', includeFontPadding: false, color: cores.texto, textAlign: 'center' },
  pressionado: { opacity: 0.66 },
  grade: { flexDirection: 'row', flexWrap: 'wrap' },
  celulaSemana: { width: '14.2857%', minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  diaSemana: { fontSize: 10, color: cores.cinzaClaro, letterSpacing: 0.3, fontWeight: '800', includeFontPadding: false },
  fimSemana: { color: cores.cinza },
  celula: { width: '14.2857%', height: 59, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 6 },
  dia: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
  diaSelecionado: { backgroundColor: cores.amarelo, elevation: 2 },
  numero: {
    color: cores.texto, fontSize: 15, lineHeight: 22, fontWeight: '600',
    includeFontPadding: false, textAlign: 'center', textAlignVertical: 'center',
  },
  foraDoMes: { color: '#657284', fontWeight: '400' },
  numeroSelecionado: { color: '#151B27', fontWeight: '900' },
  indicadores: { flexDirection: 'row', height: 8, alignItems: 'center', gap: 4, marginTop: 4 },
  ponto: { width: 5, height: 5, borderRadius: 3 },
  legenda: { flexDirection: 'row', alignItems: 'center', gap: 15, paddingHorizontal: 3,
    borderTopColor: cores.bordaSuave, borderTopWidth: 1, marginTop: 10, paddingTop: 14, flexWrap: 'wrap' },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pontoLegenda: { width: 7, height: 7, borderRadius: 4 },
  textoLegenda: { fontSize: 11, color: cores.cinzaClaro, fontWeight: '600' },
  dica: { fontSize: 10, color: cores.cinza, marginLeft: 'auto' },
});
