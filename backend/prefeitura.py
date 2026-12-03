# Compatibilidade: mantém imports legados do painel da prefeitura.
# Importações principais: routes.city, services.permissions.
from routes.city import DecisaoCadastro, router
from services.permissions import exigir_agente
