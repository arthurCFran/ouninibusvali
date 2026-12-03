// exportarRelatorioCSV(): exporta indicadores inclusive cancelamentos de alunos, sem CPFs.
// Evita fórmulas de planilha em células importadas e usa BOM UTF-8 para Excel.
// URL.createObjectURL e Blob são APIs nativas do navegador (não exigem biblioteca).

export type LinhaRelatorio = {
  viagem_id: number
  data: string
  turno: string
  status: string
  capacidade: number
  reservas: number
  embarques: number
  faltas: number
  cancelamentos_alunos: number
}

function celulaCSV(valor: string | number): string {
  const texto = String(valor ?? '')
  const seguro = /^[\s]*[=+@\-]/.test(texto) && typeof valor === 'string'
    ? `'${texto}` : texto
  return `"${seguro.replace(/"/g, '""')}"`
}

export function exportarRelatorioCSV(linhas: LinhaRelatorio[], inicio: string, fim: string): void {
  const colunas = ['Viagem', 'Data', 'Turno', 'Situação', 'Capacidade', 'Reservas', 'Embarques', 'Faltas', 'Cancelamentos de alunos']
  const registros = linhas.map(item => [
    item.viagem_id, item.data, item.turno, item.status,
    item.capacidade, item.reservas, item.embarques, item.faltas,
    item.cancelamentos_alunos,
  ])
  const conteudo = [colunas, ...registros].map(registro => registro.map(celulaCSV).join(';')).join('\r\n')
  const arquivo = new Blob(['\uFEFF', conteudo], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = `ouninibusvali-relatorio-${inicio}-a-${fim}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  // A remoção posterior permite que o navegador inicie o download antes de liberar a URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
