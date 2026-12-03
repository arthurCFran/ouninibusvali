// Design: identidade do Figma/relatório UX (preto, amarelo, verde e vermelho).
// Importar 'cores' e 'ui' nas telas para evitar estilos duplicados.
// Importações principais: react-native.
import { StyleSheet } from 'react-native';

export const cores = {
  fundo: '#101012', superficie: '#1c1c21', superficie2: '#28282f', borda: '#393942',
  amarelo: '#ffd000', amareloEscuro: '#463912', texto: '#f6f6f8',
  cinza: '#a5a5b1', cinzaClaro: '#d1d1d8', verde: '#36d48b', verdeFundo: '#143b2a',
  vermelho: '#ff6b75', vermelhoFundo: '#401f26', azulFundo: '#1a2432',
};

export const ui = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 34 },
  titulo: { color: cores.texto, fontSize: 26, lineHeight: 32, fontWeight: '800' },
  subtitulo: { color: cores.cinza, fontSize: 13, lineHeight: 20, marginTop: 7 },
  legenda: { color: cores.amarelo, fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  secao: { color: cores.texto, fontWeight: '800', fontSize: 18, marginBottom: 10 },
  pequeno: { color: cores.cinza, fontSize: 12, lineHeight: 19 },
  valor: { color: cores.texto, fontWeight: '700', fontSize: 15 },
  card: { borderRadius: 16, borderWidth: 1, borderColor: cores.borda,
    backgroundColor: cores.superficie, padding: 17, marginTop: 12 },
  barra: { height: 6, borderRadius: 8, backgroundColor: '#34343d', overflow: 'hidden', marginTop: 10 },
  entrada: { color: cores.texto, borderRadius: 10, borderWidth: 1, borderColor: '#474752',
    backgroundColor: cores.superficie2, paddingVertical: 12, paddingHorizontal: 13, fontSize: 14, marginTop: 8 },
  label: { color: cores.cinzaClaro, fontWeight: '700', fontSize: 12, marginTop: 12 },
  divisor: { height: 1, backgroundColor: cores.borda, marginVertical: 16 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aviso: { padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#5c4a14',
    backgroundColor: '#2b2514', marginTop: 12 },
  flex: { flex: 1 },
});
