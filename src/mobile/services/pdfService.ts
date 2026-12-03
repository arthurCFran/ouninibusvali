// selecionarArquivoPdf: escolhe, valida e lê o comprovante local.
// Importações principais: expo-file-system.
import { File } from 'expo-file-system';

export const LIMITE_PDF = 5 * 1024 * 1024;
export type ArquivoPDF = { nome: string; tamanho: number; conteudo: ArrayBuffer };

export async function selecionarArquivoPdf(): Promise<ArquivoPDF | null> {
  const resultado = await File.pickFileAsync({
    mimeTypes: ['application/pdf'], multipleFiles: false,
  });
  if (resultado.canceled) return null;
  const pdf = resultado.result;
  if (typeof pdf.size === 'number' && pdf.size > LIMITE_PDF) {
    throw new Error('O PDF deve ter no máximo 5 MB.');
  }
  const bytes = await pdf.bytes();
  if (bytes.byteLength === 0) throw new Error('O arquivo está vazio.');
  if (bytes.byteLength > LIMITE_PDF) throw new Error('O PDF deve ter no máximo 5 MB.');
  const assinatura = [37, 80, 68, 70, 45];
  if (!assinatura.every((numero, indice) => bytes[indice] === numero)) {
    throw new Error('O arquivo não possui um cabeçalho PDF válido.');
  }
  const conteudo = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(conteudo).set(bytes);
  return { nome: pdf.name || 'comprovante.pdf', tamanho: bytes.byteLength, conteudo };
}
