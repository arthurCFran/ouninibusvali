// Estilos das telas de entrada, cadastro e estado da conta.
// Mesma linguagem de superfície, raio, contraste e destaque do restante do app.
import { StyleSheet } from 'react-native';
import { cores } from './theme';

export const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingTop: 64, paddingBottom: 54 },
  brand: { alignItems: 'center', marginBottom: 38 },
  symbol: {
    width: 76, height: 76, borderRadius: 23, backgroundColor: cores.primario,
    alignItems: 'center', justifyContent: 'center', marginBottom: 19,
    elevation: 4, shadowColor: '#FFCE32', shadowOpacity: 0.18, shadowRadius: 16,
  },
  symbolText: { fontSize: 26, fontWeight: '900', color: '#10131A', includeFontPadding: false },
  brandName: { fontSize: 30, fontWeight: '800', color: cores.texto, letterSpacing: -0.9, includeFontPadding: false },
  subtitle: { fontSize: 14, lineHeight: 21, color: cores.secundario, marginTop: 8, textAlign: 'center' },
  form: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  title: { fontSize: 29, lineHeight: 37, fontWeight: '800', letterSpacing: -0.5, color: cores.texto, marginBottom: 8 },
  description: { fontSize: 14, lineHeight: 22, color: cores.secundario, marginBottom: 27 },
  label: { fontSize: 13, fontWeight: '700', color: cores.legenda, marginBottom: 8 },
  input: {
    backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda,
    borderRadius: 14, minHeight: 53, paddingHorizontal: 16, paddingVertical: 13,
    fontSize: 16, color: cores.texto, marginBottom: 18,
  },
  showPassword: { alignSelf: 'flex-end', paddingVertical: 9, paddingHorizontal: 5, marginBottom: 15 },
  link: { color: cores.link, fontSize: 14, fontWeight: '700' },
  button: {
    backgroundColor: cores.primario, borderRadius: 14, minHeight: 53,
    padding: 15, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FFCE32', shadowOpacity: 0.1, shadowRadius: 10, elevation: 2,
  },
  buttonText: { fontSize: 15, fontWeight: '800', color: '#141922' },
  secondaryButton: {
    backgroundColor: '#1A2231', borderWidth: 1, borderColor: cores.borda,
    borderRadius: 14, minHeight: 51, padding: 15,
    alignItems: 'center', justifyContent: 'center', marginTop: 12,
  },
  secondaryButtonText: { fontSize: 15, fontWeight: '700', color: cores.legenda },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.55 },
  profile: {
    marginBottom: 25, padding: 22, backgroundColor: '#171D29',
    borderRadius: 21, borderColor: '#273142', borderWidth: 1,
  },
  profileValue: { fontSize: 16, color: cores.texto, marginBottom: 19 },
  statusText: { fontSize: 18, fontWeight: '800', color: cores.texto, marginBottom: 8 },
  statusDescription: { fontSize: 14, lineHeight: 22, color: cores.secundario },
  footer: { textAlign: 'center', fontSize: 12, color: cores.secundario, marginTop: 35 },
  fileDetails: { fontSize: 13, lineHeight: 20, color: cores.secundario, marginBottom: 14 },
});
