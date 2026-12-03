# Compatibilidade: mantém imports legados de documentos.
# Importações principais: routes.documents, services.documents.
from routes.documents import router
from services.documents import LIMITE_PDF, salvar_comprovante, validar_pdf
