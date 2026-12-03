// dataMunicipal(): converte um instante ISO para a data civil de Santa Catarina.
// diaSemanaMunicipal(): converte a data YYYY-MM-DD para segunda=0 ... domingo=6.
// Origem: Intl.DateTimeFormat e Date são APIs JavaScript nativas do React Native.
// A regra do transporte usa America/Sao_Paulo, não o fuso do telefone.

const FUSO_MUNICIPAL = 'America/Sao_Paulo';

export function dataMunicipal(partida: string): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: FUSO_MUNICIPAL,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(partida));
  const valor = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

export function diaSemanaMunicipal(partida: string): number {
  const data = dataMunicipal(partida);
  return (new Date(`${data}T12:00:00Z`).getUTCDay() + 6) % 7;
}

export function horaMunicipal(partida: string): string {
  return new Date(partida).toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit', timeZone: FUSO_MUNICIPAL,
  });
}
