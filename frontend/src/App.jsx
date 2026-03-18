import { useState } from 'react'
import './App.css'
import TransferPage from './pages/TransferPage'
import HistoryPage from './pages/HistoryPage'

function App() {
  const [tab, setTab] = useState('transfer')

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <div className="nav-brand">
            <span className="nav-dot" aria-hidden="true" />
            Tarjeta Virtual
          </div>
          <nav className="nav-tabs" aria-label="Navegación">
            <button
              className="nav-tab"
              data-active={tab === 'transfer'}
              onClick={() => setTab('transfer')}
              type="button"
            >
              Enviar
            </button>
            <button
              className="nav-tab"
              data-active={tab === 'history'}
              onClick={() => setTab('history')}
              type="button"
            >
              Historial
            </button>
          </nav>
        </div>
      </header>

      {tab === 'transfer' ? <TransferPage /> : <HistoryPage />}
    </>
  )
}

export default App
