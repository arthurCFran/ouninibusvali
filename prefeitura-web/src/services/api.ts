// API_URL: endereço HTTPS do backend.
// requisitar(): executa requisições com limite de espera.
// descricaoErro(): traduz falhas de conexão.

export const API_URL = import.meta.env.VITE_API_URL || 'https://ouninibusvali.onrender.com'
const TIMEOUT_API = 60000

export async function requisitar(caminho: string, opcoes: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_API)
  try {
    return await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeout)
  }
}

export function descricaoErro(erro: unknown, mensagem: string): string {
  if (!(erro instanceof Error)) return mensagem
  if (erro.name === 'AbortError') return 'Tempo de conexão esgotado. Tente novamente.'
  if (erro instanceof TypeError && erro.message === 'Failed to fetch') {
    return 'Não foi possível conectar ao serviço. Confira sua internet e tente novamente.'
  }
  return erro.message
}

export async function detalheHttp(resposta: Response, padrao: string): Promise<string> {
  const dados: unknown = await resposta.json().catch(() => null)
  if (dados && typeof dados === 'object' && 'detail' in dados) {
    if (typeof dados.detail === 'string') return dados.detail
    // Erros de validação chegam como uma lista; não exponha objetos internos da API.
    if (resposta.status === 422 && Array.isArray(dados.detail)) {
      const erro = dados.detail[0] as { loc?: unknown } | undefined
      const campo = Array.isArray(erro?.loc) ? erro.loc[erro.loc.length - 1] : null
      const campos: Record<string, string> = {
        cpf: 'CPF', nome: 'nome', email: 'e-mail', senha: 'senha',
        matricula_funcional: 'matrícula funcional', matricula: 'matrícula',
        capacidade: 'capacidade', partida: 'partida', titulo: 'título',
      }
      if (campo === 'cpf') return 'CPF inválido. Confira os 11 dígitos informados.'
      if (typeof campo === 'string' && campos[campo]) {
        return `Confira o campo ${campos[campo]} e tente novamente.`
      }
      return 'Confira os dados informados e tente novamente.'
    }
  }
  if (resposta.status === 401) return 'Sua sessão expirou. Entre novamente.'
  if (resposta.status === 403) return 'Você não tem permissão para realizar esta ação.'
  if (resposta.status >= 500) return 'Não foi possível concluir a operação agora. Tente novamente mais tarde.'
  return padrao
}
