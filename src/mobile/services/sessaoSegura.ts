// guardarToken(): salva o JWT criptografado usando SecureStore da Expo.
// recuperarToken(): lê o token após reabrir o aplicativo.
// apagarToken(): remove a sessão armazenada após logout ou expiração.
// Origem: expo-secure-store (módulo nativo Android/iOS); não usa AsyncStorage.

import * as SecureStore from 'expo-secure-store';

const CHAVE = 'ouninibusvali.jwt';

export async function guardarToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(CHAVE, token);
}

export async function recuperarToken(): Promise<string | null> {
  return SecureStore.getItemAsync(CHAVE);
}

export async function apagarToken(): Promise<void> {
  await SecureStore.deleteItemAsync(CHAVE);
}
