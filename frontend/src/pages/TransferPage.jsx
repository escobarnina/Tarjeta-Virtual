import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'
import TransferReceipt from '../components/TransferReceipt'
import './pages.css'

function WalletOption({ wallet }) {
  return (
    <>
      {wallet.account_number} — {wallet.currency} {Number(wallet.balance).toFixed(2)}
    </>
  )
}

export default function TransferPage() {
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [senderId, setSenderId] = useState('')
  const [receiverId, setReceiverId] = useState('')
  const [amount, setAmount] = useState('25.50')
  const [fee, setFee] = useState('0.00')
  const [reference, setReference] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [receipt, setReceipt] = useState(null)

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await api.listWallets()
        if (!alive) return
        setWallets(Array.isArray(data) ? data : [])
        const first = data?.[0]?.id
        const second = data?.[1]?.id
        setSenderId(first ? String(first) : '')
        setReceiverId(second ? String(second) : '')
      } catch (e) {
        if (!alive) return
        setError(e.message || 'Error cargando wallets')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  const sender = useMemo(
    () => wallets.find((w) => String(w.id) === String(senderId)),
    [wallets, senderId],
  )
  const receiver = useMemo(
    () => wallets.find((w) => String(w.id) === String(receiverId)),
    [wallets, receiverId],
  )

  async function onSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    setReceipt(null)

    try {
      if (!senderId || !receiverId) throw new Error('Selecciona wallets')
      if (senderId === receiverId) throw new Error('Remitente y beneficiario deben ser distintos')
      if (!sender || !receiver) throw new Error('Wallet inválida')

      const payload = {
        sender_wallet_id: Number(senderId),
        receiver_wallet_id: Number(receiverId),
        amount: Number(amount),
        fee: Number(fee || 0),
        status: 'COMPLETADO',
        reference_number: reference || null,
      }

      const res = await api.createTransaction(payload)
      const tx = res?.transaccion || res?.transaction || res?.transaccion
      const referenceNumber = tx?.reference_number || payload.reference_number || '—'

      setReceipt({
        amount: tx?.amount ?? payload.amount,
        status: tx?.status ?? 'COMPLETADO',
        date: tx?.created_at ?? new Date(),
        transactionId: tx?.id ?? '—',
        reference: referenceNumber,
        beneficiary: receiver.account_number,
        fee: tx?.fee ?? payload.fee,
        exchangeRate: tx?.exchange_rate ?? 1,
        currency: receiver.currency || sender.currency || 'BOB',
      })
    } catch (e2) {
      setError(e2.message || 'Error al enviar transferencia')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-wrap">
      <div className="p-grid">
        <section className="p-card">
          <header className="p-head">
            <h2>Enviar transferencia</h2>
            <p>Selecciona remitente, beneficiario y monto.</p>
          </header>

          {error ? <div className="p-error">{error}</div> : null}

          <form className="p-form" onSubmit={onSubmit}>
            <label className="p-field">
              <span>Wallet remitente</span>
              <select
                value={senderId}
                onChange={(e) => setSenderId(e.target.value)}
                disabled={loading || submitting}
                required
              >
                <option value="" disabled>
                  {loading ? 'Cargando...' : 'Selecciona'}
                </option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.account_number} — {w.currency} {Number(w.balance).toFixed(2)}
                  </option>
                ))}
              </select>
            </label>

            <label className="p-field">
              <span>Beneficiario</span>
              <select
                value={receiverId}
                onChange={(e) => setReceiverId(e.target.value)}
                disabled={loading || submitting}
                required
              >
                <option value="" disabled>
                  {loading ? 'Cargando...' : 'Selecciona'}
                </option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.account_number} — {w.currency} {Number(w.balance).toFixed(2)}
                  </option>
                ))}
              </select>
            </label>

            <div className="p-row">
              <label className="p-field">
                <span>Monto</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={submitting}
                  required
                />
              </label>

              <label className="p-field">
                <span>Comisión</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  disabled={submitting}
                />
              </label>
            </div>

            <label className="p-field">
              <span>Referencia (opcional)</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                disabled={submitting}
                placeholder="Ej: 9876543210"
              />
            </label>

            <button className="p-btn" type="submit" disabled={submitting || loading}>
              {submitting ? 'Enviando...' : 'Enviar'}
            </button>
          </form>
        </section>

        <section className="p-card">
          <header className="p-head">
            <h2>Comprobante</h2>
            <p>Vista previa del resultado.</p>
          </header>

          {receipt ? (
            <TransferReceipt {...receipt} />
          ) : (
            <div className="p-empty">
              <div className="p-emptyTitle">Aún no hay comprobante</div>
              <div className="p-emptyText">Envía una transferencia para ver el detalle.</div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}


