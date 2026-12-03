# Compatibilidade: mantém imports legados de autenticação.
# Importações principais: routes.auth, services.auth.
from routes.auth import LoginEntrada, LoginResposta, router
from services.auth import erro_autenticacao, obter_usuario_atual
