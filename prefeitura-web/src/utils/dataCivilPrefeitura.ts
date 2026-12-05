// dataCivilPrefeitura(): formata a data de São Paulo como AAAA-MM-DD.
export function dataCivilPrefeitura(data = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(data)
  const valor = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? ''
  return `${valor('year')}-${valor('month')}-${valor('day')}`
}
