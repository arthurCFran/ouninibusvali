// Interface: componentes visuais reutilizáveis dos perfis aluno e motorista.
// Origem: react-native fornece View, Text e Pressable; design.ts fornece cores.
// BotaoAcao: botão primário/secundário; Etiqueta: estado; Navegacao: barra inferior.
// Cabecalho: identidade OU; MedidorVagas: proporção real de ocupação.

import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, ui } from '../styles/design';

export function Cabecalho({ subtitulo, compacto = false }: { subtitulo: string; compacto?: boolean }) {
  return <View style={[s.marca, compacto && { marginBottom: 10 }]}>
    <View style={s.logo}><Text style={s.logoTexto}>OU</Text></View>
    <View style={{ flex: 1 }}><Text style={s.nome}>OUninibusvali</Text>
      <Text style={ui.pequeno}>{subtitulo}</Text></View>
    <View style={s.ponto}/>
  </View>;
}

export function BotaoAcao({ titulo, onPress, tipo = 'primario', desabilitado = false }: {
  titulo: string; onPress: () => void; tipo?: 'primario' | 'secundario' | 'perigo' | 'verde'; desabilitado?: boolean;
}) {
  return <Pressable onPress={onPress} disabled={desabilitado} accessibilityRole="button"
    accessibilityState={{ disabled: desabilitado }} style={({ pressed }) => [s.botao,
      tipo === 'secundario' && s.secundario, tipo === 'perigo' && s.perigo,
      tipo === 'verde' && s.verde, (pressed || desabilitado) && { opacity: desabilitado ? 0.4 : 0.8 }]}>
    <Text style={[s.botaoTexto, (tipo === 'secundario' || tipo === 'perigo') && { color: cores.texto }]}>{titulo}</Text>
  </Pressable>;
}

export function Etiqueta({ texto, tom = 'amarelo' }: { texto: string; tom?: 'amarelo' | 'verde' | 'vermelho' | 'cinza' }) {
  const palette = {
    amarelo: [cores.amareloEscuro, cores.amarelo], verde: [cores.verdeFundo, cores.verde],
    vermelho: [cores.vermelhoFundo, cores.vermelho], cinza: [cores.superficie2, cores.cinzaClaro],
  }[tom];
  return <View style={[s.etiqueta, { backgroundColor: palette[0] }]}>
    <Text style={[s.etiquetaTexto, { color: palette[1] }]}>{texto}</Text>
  </View>;
}

export function Cartao({ children, destaque = false }: { children: ReactNode; destaque?: boolean }) {
  return <View style={[ui.card, destaque && { borderColor: '#725D30', backgroundColor: '#202633' }]}>{children}</View>;
}

export function MedidorVagas({ ocupacao, capacidade }: { ocupacao: number; capacidade: number }) {
  const percentual = capacidade > 0 ? Math.min(100, Math.max(0, ocupacao / capacidade * 100)) : 0;
  return <View style={{ marginTop: 11 }}>
    <View style={ui.linha}><Text style={ui.pequeno}>Ocupação do veículo</Text>
      <Text style={ui.pequeno}>{ocupacao} / {capacidade} assentos</Text></View>
    <View style={ui.barra}><View style={{ width: `${percentual}%`, height: '100%',
      backgroundColor: percentual >= 90 ? cores.vermelho : cores.amarelo, borderRadius: 8 }}/></View>
  </View>;
}

export function Vazio({ titulo, detalhe }: { titulo: string; detalhe: string }) {
  return <View style={[ui.card, { paddingVertical: 34, paddingHorizontal: 24, alignItems: 'center' }]}>
    <View style={s.vazioIcone}><Text style={s.vazioSimbolo}>◇</Text></View>
    <Text style={[ui.valor, { fontSize: 17, marginTop: 14, textAlign: 'center' }]}>{titulo}</Text>
    <Text style={[ui.pequeno, { textAlign: 'center', marginTop: 7, maxWidth: 260, lineHeight: 21 }]}>{detalhe}</Text>
  </View>;
}

export type AbaAluno = 'inicio' | 'calendario' | 'reservas' | 'percurso' | 'perfil';
const itens: Array<{ id: AbaAluno; icone: string; texto: string }> = [
  { id: 'inicio', icone: '⌂', texto: 'Início' },
  { id: 'calendario', icone: '▦', texto: 'Calendário' },
  { id: 'reservas', icone: '▤', texto: 'Reservas' },
  { id: 'percurso', icone: '⌁', texto: 'Percurso' },
  { id: 'perfil', icone: '◉', texto: 'Perfil' },
];

export function NavegacaoAluno({ atual, selecionar }: { atual: AbaAluno; selecionar: (aba: AbaAluno) => void }) {
  return <View style={s.nav} accessibilityRole="tablist">{itens.map(item =>
    <Pressable key={item.id} onPress={() => selecionar(item.id)} accessibilityRole="tab"
      accessibilityState={{ selected: atual === item.id }} style={s.navItem}>
      <View style={[s.navIconeFundo, atual === item.id && s.navSelecionada]}>
        <Text style={[s.navIcone, atual === item.id && { color: cores.amarelo }]}>{item.icone}</Text>
      </View>
      <Text numberOfLines={1} style={[s.navTexto, atual === item.id && s.navTextoAtivo]}>{item.texto}</Text>
    </Pressable>)}</View>;
}

const s = StyleSheet.create({
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 26 },
  logo: { width: 45, height: 45, borderRadius: 14, backgroundColor: cores.amarelo,
    alignItems: 'center', justifyContent: 'center', elevation: 2 },
  logoTexto: { fontWeight: '900', color: '#17202E', fontSize: 17 },
  nome: { fontWeight: '800', fontSize: 18, letterSpacing: -0.5, color: cores.texto },
  ponto: { width: 8, height: 8, backgroundColor: cores.verde, borderRadius: 5,
    borderWidth: 2, borderColor: '#1C5246' },
  botao: { minHeight: 48, paddingVertical: 13, paddingHorizontal: 16, backgroundColor: cores.amarelo,
    borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12, elevation: 1 },
  secundario: { backgroundColor: cores.superficie2, borderWidth: 1, borderColor: cores.bordaSuave, elevation: 0 },
  perigo: { backgroundColor: cores.vermelhoFundo, borderWidth: 1, borderColor: '#63404B', elevation: 0 },
  verde: { backgroundColor: cores.verde },
  botaoTexto: { color: '#151B25', fontWeight: '800', textAlign: 'center', fontSize: 14 },
  etiqueta: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 9, alignSelf: 'flex-start' },
  etiquetaTexto: { fontWeight: '800', letterSpacing: 0.25, fontSize: 10 },
  vazioIcone: { width: 54, height: 54, borderRadius: 18, backgroundColor: cores.azulFundo,
    alignItems: 'center', justifyContent: 'center' },
  vazioSimbolo: { fontSize: 29, color: cores.azul, lineHeight: 36, includeFontPadding: false },
  nav: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#141B27',
    borderTopWidth: 1, borderTopColor: cores.bordaSuave, paddingTop: 10,
    paddingBottom: Platform.OS === 'android' ? 35 : 23, paddingHorizontal: 7 },
  navItem: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 60, gap: 4 },
  navIconeFundo: { minWidth: 44, height: 33, paddingHorizontal: 10,
    borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  navSelecionada: { backgroundColor: cores.amareloEscuro },
  navIcone: { color: '#91A0B3', fontSize: 23, lineHeight: 29, includeFontPadding: false,
    textAlign: 'center', fontWeight: '700' },
  navTexto: { color: '#A5B2C3', fontSize: 10, fontWeight: '700', includeFontPadding: false },
  navTextoAtivo: { color: cores.amarelo, fontWeight: '800' },
});
