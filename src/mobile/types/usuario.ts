// Usuario: tipo público de usuário retornado pela API.
// Sessao: autenticação JWT e dados do usuário.
export type Usuario = {
  id: number;
  nome: string;
  email: string;
  perfil: string;
  status: string;
  matricula_academica?: string | null;
  matricula_funcional?: string | null;
  bairro?: string | null;
  supervisor?: boolean;
  troca_senha_obrigatoria?: boolean;
  comprovante_valido_ate?: string | null;
};

export type Sessao = {
  access_token: string;
  usuario: Usuario;
};

export function usuarioValido(valor: unknown): valor is Usuario {
  if (typeof valor !== 'object' || valor === null) return false;
  const u = valor as Record<string, unknown>;
  return typeof u.id === 'number' && typeof u.nome === 'string' &&
    typeof u.email === 'string' && typeof u.perfil === 'string' &&
    typeof u.status === 'string';
}

export function sessaoValida(valor: unknown): valor is Sessao {
  if (typeof valor !== 'object' || valor === null) return false;
  const s = valor as Record<string, unknown>;
  return typeof s.access_token === 'string' && s.access_token.length > 0 &&
    usuarioValido(s.usuario);
}
