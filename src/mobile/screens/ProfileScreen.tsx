// ProfileScreen: apresenta perfil e situação do cadastro na prefeitura.
// Importações principais: ../components/Marca, ../components/Botao, ../styles/estilos, ../components/SegurancaConta.
import { ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Marca } from '../components/Marca';
import { Botao } from '../components/Botao';
import { estilos } from '../styles/estilos';
import { SegurancaConta } from '../components/SegurancaConta';
import type { Usuario } from '../types/usuario';

const nomesPerfil: Record<string, string> = {
  aluno: 'Aluno', motorista: 'Motorista', agente: 'Agente da Prefeitura',
};
const nomesStatus: Record<string, string> = {
  pendente: 'Pendente', aprovado: 'Aprovado', rejeitado: 'Rejeitado',
};
const descricoesStatus: Record<string, string> = {
  pendente: 'Seu cadastro está aguardando aprovação.',
  aprovado: 'Seu cadastro foi aprovado.',
  rejeitado: 'Seu cadastro foi rejeitado. Entre em contato com a gestão.',
};

type Props = { usuario: Usuario; token: string; carregando: boolean; onAtualizar: () => Promise<void>; onSair: () => void };

export function ProfileScreen({ usuario, token, carregando, onAtualizar, onSair }: Props) {
  return <View style={estilos.container}>
    <StatusBar style="light" />
    <ScrollView contentContainerStyle={estilos.content}>
      <Marca />
      <View style={estilos.form}>
        <Text style={estilos.title}>Olá, {usuario.nome}!</Text>
        <Text style={estilos.description}>Você está conectado à sua conta.</Text>
        <View style={estilos.profile}>
          <Text style={estilos.label}>E-mail</Text>
          <Text style={estilos.profileValue}>{usuario.email}</Text>
          <Text style={estilos.label}>Perfil</Text>
          <Text style={estilos.profileValue}>{nomesPerfil[usuario.perfil] ?? usuario.perfil}</Text>
          <Text style={estilos.label}>Status do cadastro</Text>
          <Text style={estilos.statusText}>{nomesStatus[usuario.status] ?? usuario.status}</Text>
          <Text style={estilos.statusDescription}>
            {descricoesStatus[usuario.status] ?? 'Consulte a gestão para mais informações.'}
          </Text>
        </View>
        <Botao texto={carregando ? 'Atualizando...' : 'Atualizar status'}
          onPress={() => void onAtualizar()} disabled={carregando} />
        <SegurancaConta token={token} sair={onSair}/>
        <Botao secundario texto="Sair" onPress={onSair} disabled={carregando} />
      </View>
    </ScrollView>
  </View>;
}
