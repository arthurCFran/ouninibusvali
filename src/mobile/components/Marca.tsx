// Marca: exibe a identidade visual do OUninibusvali.
// Importações principais: ../styles/estilos, react-native.
import { Text, View } from 'react-native';
import { estilos } from '../styles/estilos';

export function Marca() {
  return <View style={estilos.brand}>
    <View style={estilos.symbol}><Text style={estilos.symbolText}>OU</Text></View>
    <Text style={estilos.brandName}>OUninibusvali</Text>
    <Text style={estilos.subtitle}>Seu caminho para a universidade.</Text>
  </View>;
}
