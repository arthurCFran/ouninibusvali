// Botao: ação primária ou secundária reutilizável com estados de toque.
// Importações principais: ../styles/estilos, react-native.
import { Pressable, Text } from 'react-native';
import { estilos } from '../styles/estilos';

type Props = {
  texto: string;
  onPress: () => void;
  disabled?: boolean;
  secundario?: boolean;
};

export function Botao({ texto, onPress, disabled = false, secundario = false }: Props) {
  return <Pressable
    style={({ pressed }) => [
      secundario ? estilos.secondaryButton : estilos.button,
      pressed && estilos.pressed,
      disabled && estilos.disabled,
    ]}
    onPress={onPress} disabled={disabled} accessibilityRole="button"
    accessibilityState={{ disabled }}
  ><Text style={secundario ? estilos.secondaryButtonText : estilos.buttonText}>{texto}</Text></Pressable>;
}
