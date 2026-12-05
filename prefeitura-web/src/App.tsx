// App: controla a navegação e conecta as páginas à lógica administrativa.

// Importações principais: ./components/Cabecalho, ./components/ComprovanteModal, ./hooks/usePrefeitura, ./pages/LoginPage.
import { Cabecalho } from './components/Cabecalho'
import { ComprovanteModal } from './components/ComprovanteModal'
import { usePrefeitura } from './hooks/usePrefeitura'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { EstudantesPage } from './pages/EstudantesPage'
import { GestaoPage } from './pages/GestaoPage'
// Estas páginas importam apiGestao dos services e não acessam o banco diretamente.
import { OperacaoPage } from './pages/OperacaoPage'
import { AvisosPage } from './pages/AvisosPage'
import { RelatoriosPage } from './pages/RelatoriosPage'
import { PresencasPage } from './pages/PresencasPage'
import { ContaPage } from './pages/ContaPage'
import './styles/App.css'
import './styles/polish.css'

function App() {
  const controller = usePrefeitura()
  if (!controller.usuario || !controller.token) {
    return <LoginPage erro={controller.erro} carregando={controller.carregando} onEntrar={controller.login} />
  }
  if (controller.usuario.troca_senha_obrigatoria) {
    return <main className="painel"><section className="conteudo">
      <ContaPage token={controller.token} onVoltar={controller.sair} onSenhaAlterada={controller.sair} obrigatoria />
    </section></main>
  }
  return (
    <main className="painel">
      <Cabecalho usuario={controller.usuario} onSair={controller.sair} />
      <section className="conteudo">
        {controller.pagina === 'inicio'
          ? <DashboardPage usuario={controller.usuario} token={controller.token}
            onAbrirPagina={controller.abrirPagina} />
          : controller.pagina === 'estudantes' ? <EstudantesPage controller={controller} />
          : controller.pagina === 'operacao' ? <OperacaoPage token={controller.token} onVoltar={() => controller.abrirPagina('inicio')} />
          : controller.pagina === 'avisos' ? <AvisosPage token={controller.token} onVoltar={() => controller.abrirPagina('inicio')} />
          : controller.pagina === 'presencas' ? <PresencasPage token={controller.token} supervisor={Boolean(controller.usuario.supervisor)} onVoltar={() => controller.abrirPagina('inicio')} />
          : controller.pagina === 'relatorios' ? <RelatoriosPage token={controller.token} onVoltar={() => controller.abrirPagina('inicio')} />
          : controller.pagina === 'conta' ? <ContaPage token={controller.token} onVoltar={() => controller.abrirPagina('inicio')} onSenhaAlterada={controller.sair} />
          : <GestaoPage key={controller.pagina} token={controller.token} pagina={controller.pagina}
              supervisor={Boolean(controller.usuario.supervisor)} onVoltar={() => controller.abrirPagina('inicio')} />}
      </section>
      {controller.comprovante && <ComprovanteModal comprovante={controller.comprovante}
        onFechar={controller.fecharComprovante} />}
    </main>
  )
}

export default App
