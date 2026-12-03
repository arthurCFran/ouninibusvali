// estilos: aparência compartilhada das telas mobile.
// Importações principais: ./theme, react-native.
import { StyleSheet } from 'react-native';
import { cores } from './theme';

export const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 64 },
  brand: { alignItems: 'center', marginBottom: 40 },
  symbol: { width: 76, height: 76, borderRadius: 24, backgroundColor: cores.primario, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  symbolText: { fontSize: 26, fontWeight: '900', color: '#161616' },
  brandName: { fontSize: 32, fontWeight: '800', color: cores.texto },
  subtitle: { fontSize: 15, color: cores.secundario, marginTop: 8, textAlign: 'center' },
  form: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  title: { fontSize: 25, fontWeight: '700', color: cores.texto, marginBottom: 8 },
  description: { fontSize: 15, lineHeight: 22, color: cores.secundario, marginBottom: 28 },
  label: { fontSize: 14, fontWeight: '600', color: cores.legenda, marginBottom: 8 },
  input: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 15, fontSize: 16, color: cores.texto, marginBottom: 18 },
  showPassword: { alignSelf: 'flex-end', paddingVertical: 10, paddingHorizontal: 4, marginBottom: 18 },
  link: { color: cores.link, fontSize: 14, fontWeight: '600' },
  button: { backgroundColor: cores.primario, borderRadius: 12, padding: 17, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#161616' },
  secondaryButton: { borderWidth: 1, borderColor: cores.borda, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 12 },
  secondaryButtonText: { fontSize: 16, fontWeight: '600', color: cores.legenda },
  pressed: { opacity: 0.75 }, disabled: { opacity: 0.6 },
  profile: { marginBottom: 28 },
  profileValue: { fontSize: 16, color: cores.texto, marginBottom: 22 },
  statusText: { fontSize: 18, fontWeight: '700', color: cores.texto, marginBottom: 8 },
  statusDescription: { fontSize: 15, lineHeight: 22, color: cores.secundario },
  footer: { textAlign: 'center', fontSize: 12, color: cores.secundario, marginTop: 40 },
  fileDetails: { fontSize: 13, color: cores.secundario, marginBottom: 14 },
});
