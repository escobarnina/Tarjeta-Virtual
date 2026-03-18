import './TransferReceipt.css'

function formatMoney(amount, currency) {
  const n = Number(amount)
  if (Number.isNaN(n)) return `${amount} ${currency}`.trim()
  return new Intl.NumberFormat('es-BO', {
    style: 'currency',
    currency: currency || 'BOB',
    maximumFractionDigits: 2,
  }).format(n)
}

function formatDate(value) {
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d)
}

export default function TransferReceipt({
  amount,
  status = 'COMPLETADO',
  date,
  transactionId,
  reference,
  beneficiary,
  fee = 0,
  exchangeRate = 1,
  currency = 'BOB',
}) {
  const isCompleted = String(status).toUpperCase() === 'COMPLETADO'

  return (
    <div className="tr-page">
      <div className="tr-card" role="region" aria-label="Comprobante de transferencia">
        <header className="tr-header">
          <div className="tr-title">
            <div className="tr-badge" data-variant={isCompleted ? 'success' : 'neutral'}>
              {isCompleted ? 'Completado' : String(status)}
            </div>
            <h1 className="tr-h1">Comprobante</h1>
            <p className="tr-sub">{formatDate(date)}</p>
          </div>

          <div className="tr-amount" aria-label="Monto transferido">
            {formatMoney(amount, currency)}
          </div>
        </header>

        <div className="tr-grid">
          <div className="tr-row">
            <div className="tr-k">Beneficiario</div>
            <div className="tr-v">{beneficiary}</div>
          </div>

          <div className="tr-row">
            <div className="tr-k">ID transacción</div>
            <div className="tr-v tr-mono">{transactionId}</div>
          </div>

          <div className="tr-row">
            <div className="tr-k">Referencia</div>
            <div className="tr-v tr-mono">{reference}</div>
          </div>

          <div className="tr-row">
            <div className="tr-k">Comisión</div>
            <div className="tr-v">{formatMoney(fee, currency)}</div>
          </div>

          <div className="tr-row">
            <div className="tr-k">Tasa de cambio</div>
            <div className="tr-v">1 {currency} = {Number(exchangeRate).toFixed(2)} {currency}</div>
          </div>
        </div>

        <footer className="tr-footer">
          <span className="tr-footnote">Demo Tarjeta Virtual</span>
          <span className="tr-footnote tr-mono">#{reference}</span>
        </footer>
      </div>
    </div>
  )
}


