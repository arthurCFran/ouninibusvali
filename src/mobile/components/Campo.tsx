// Campo: rótulo e entrada de texto padronizados.
// Importações principais: ../styles/estilos, ../styles/theme, react-native.
import { Text, TextInput } from 'react-native';
import type { TextInputProps } from 'react-native';
import { estilos } from '../styles/estilos';
import { cores } from '../styles/theme';

type Props = TextInputProps & { rotulo: string };

export function Campo({ rotulo, ...propriedades }: Props) {
  return <>
    <Text style={estilos.label}>{rotulo}</Text>
    <TextInput style={estilos.input} placeholderTextColor={cores.placeholder}
      accessibilityLabel={rotulo} {...propriedades} />
  </>;
}
