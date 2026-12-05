// Sistema visual compartilhado: cores, profundidade e hierarquia das telas mobile.
// Sem dependência de bibliotecas adicionais; compatível com o APK Expo atual.
import { StyleSheet } from 'react-native';

export const cores = {
  fundo: '#0B0F17',
  superficie: '#171D29',
  superficie2: '#212A3A',
  superficieElevada: '#263143',
  borda: '#303B4B',
  bordaSuave: '#273142',
  amarelo: '#FFCE32',
  amareloEscuro: '#483A1E',
  texto: '#F7F9FC',
  cinza: '#A4B1C2',
  cinzaClaro: '#D5DCE7',
  verde: '#44D4A3',
  verdeFundo: '#173D36',
  vermelho: '#FF8393',
  vermelhoFundo: '#40232D',
  azul: '#78B7FF',
  azulFundo: '#172D49',
};

export const ui = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingTop: 34, paddingBottom: 32 },
  titulo: { color: cores.texto, fontSize: 30, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, includeFontPadding: false },
  subtitulo: { color: cores.cinza, fontSize: 14, lineHeight: 22, marginTop: 7 },
  legenda: { color: cores.amarelo, fontSize: 11, lineHeight: 17, letterSpacing: 1.5, fontWeight: '800', includeFontPadding: false },
  secao: { color: cores.texto, fontWeight: '800', fontSize: 19, lineHeight: 26, marginBottom: 10, letterSpacing: -0.3 },
  pequeno: { color: cores.cinza, fontSize: 12, lineHeight: 19 },
  valor: { color: cores.texto, fontWeight: '700', fontSize: 15, lineHeight: 22 },
  card: {
    borderRadius: 22, borderWidth: 1, borderColor: cores.bordaSuave,
    backgroundColor: cores.superficie, padding: 19, marginTop: 14,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.12, shadowRadius: 14, elevation: 2,
  },
  barra: { height: 7, borderRadius: 8, backgroundColor: '#303A4C', overflow: 'hidden', marginTop: 12 },
  entrada: {
    color: cores.texto, borderRadius: 13, borderWidth: 1, borderColor: cores.borda,
    backgroundColor: cores.superficie2, paddingVertical: 13,
    paddingHorizontal: 15, fontSize: 15, marginTop: 8,
  },
  label: { color: cores.cinzaClaro, fontWeight: '700', fontSize: 12, marginTop: 13 },
  divisor: { height: 1, backgroundColor: cores.bordaSuave, marginVertical: 18 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aviso: { padding: 16, borderRadius: 15, borderWidth: 1, borderColor: '#715B2A', backgroundColor: '#31291D', marginTop: 14 },
  flex: { flex: 1 },
});
