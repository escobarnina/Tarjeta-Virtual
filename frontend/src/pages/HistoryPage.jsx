import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import './pages.css'

function fmtDate(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value || '')
  return new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'short' }).format(d)
}

export default function HistoryPage() {
  const [txs, setTxs] = useState([])
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [t, w] = await Promise.all([api.listTransactions(), api.listWallets()])
        if (!alive) return
        setTxs(Array.isArray(t) ? t : [])
        setWallets(Array.isArray(w) ? w : [])
      } catch (e) {
        if (!alive) return
        setError(e.message || 'Error cargando historial')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  const walletById = useMemo(() => {
    const map = new Map()
    for (const w of wallets) map.set(String(w.id), w)
    return map
  }, [wallets])

  return (
    <div className="p-wrap">
      <section className="p-card">
        <header className="p-head">
          <h2>Historial</h2>
          <p>Últimas transacciones registradas.</p>
        </header>

        {error ? <div className="p-error">{error}</div> : null}

        {loading ? (
          <div className="p-empty">
            <div className="p-emptyTitle">Cargando...</div>
          </div>
        ) : txs.length === 0 ? (
          <div className="p-empty">
            <div className="p-emptyTitle">Sin transacciones</div>
            <div className="p-emptyText">Cuando envíes una transferencia, aparecerá aquí.</div>
          </div>
        ) : (
          <div className="p-tableWrap">
            <table className="p-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>Remitente</th>
                  <th>Beneficiario</th>
                  <th>Monto</th>
                  <th>Fee</th>
                  <th>Estado</th>
                  <th>Ref</th>
                </tr>
              </thead>
              <tbody>
                {txs
                  .slice()
                  .sort((a, b) => Number(b.id) - Number(a.id))
                  .map((t) => {
                    const s = walletById.get(String(t.sender_wallet_id))
                    const r = walletById.get(String(t.receiver_wallet_id))
                    return (
                      <tr key={t.id}>
                        <td className="p-mono">{t.id}</td>
                        <td>{fmtDate(t.created_at)}</td>
                        <td className="p-mono">{s?.account_number || t.sender_wallet_id}</td>
                        <td className="p-mono">{r?.account_number || t.receiver_wallet_id}</td>
                        <td>{Number(t.amount).toFixed(2)}</td>
                        <td>{Number(t.fee || 0).toFixed(2)}</td>
                        <td>
                          <span className="p-pill" data-variant={String(t.status).toUpperCase() === 'COMPLETADO' ? 'success' : 'neutral'}>
                            {t.status}
                          </span>
                        </td>
                        <td className="p-mono">{t.reference_number || '—'}</td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}


