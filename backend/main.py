import hashlib
import logging
import secrets
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from .database import engine, SessionLocal
from . import models, schemas
import random

app = FastAPI()

logger = logging.getLogger("tarjetavirtual")


@app.on_event("startup")
def on_startup():
    """
    Intentamos crear tablas al iniciar.
    Si la DB no está disponible (o credenciales mal), no tumbamos el servidor:
    el usuario podrá ver el backend levantado y corregir DATABASE_URL.
    """
    try:
        models.Base.metadata.create_all(bind=engine)
    except Exception as e:
        logger.exception("No se pudo conectar/crear tablas. Revisa DATABASE_URL. Error: %s", e)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def inicio():
    return {"mensaje": "Backend de tarjeta virtual funcionando"}


@app.get("/test-db")
def test_db():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {"conexion": "ok", "resultado": result.scalar()}


@app.post("/users")
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = (
        db.query(models.User).filter(models.User.email == user.email).first()
    )
    if existing_user:
        raise HTTPException(status_code=400, detail="El email ya existe")

    # Demo: hash simple + salt (evita guardar password en texto plano)
    salt = secrets.token_hex(16)
    password_hash = hashlib.sha256(f"{salt}{user.password}".encode("utf-8")).hexdigest()
    stored = f"sha256${salt}${password_hash}"

    new_user = models.User(
        full_name=user.full_name, email=str(user.email), password=stored
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return schemas.UserOut.model_validate(new_user)


@app.get("/users")
def list_users(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    return [schemas.UserOut.model_validate(u) for u in users]


@app.post("/wallets")
def create_wallet(wallet: schemas.WalletCreate, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == wallet.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    existing_wallet = (
        db.query(models.Wallet).filter(models.Wallet.user_id == wallet.user_id).first()
    )
    if existing_wallet:
        raise HTTPException(status_code=400, detail="Ese usuario ya tiene wallet")

    new_wallet = models.Wallet(
        user_id=wallet.user_id,
        account_number=wallet.account_number,
        balance=wallet.balance,
        currency=wallet.currency,
    )
    db.add(new_wallet)
    db.commit()
    db.refresh(new_wallet)
    return schemas.WalletOut.model_validate(new_wallet)


@app.get("/wallets")
def list_wallets(db: Session = Depends(get_db)):
    wallets = db.query(models.Wallet).all()
    return [schemas.WalletOut.model_validate(w) for w in wallets]


@app.post("/transactions")
def create_transaction(transaction: schemas.TransactionCreate, db: Session = Depends(get_db)):
    """
    Endpoint compatible con tu estructura actual.
    Recomendado para demo: usa `/transfers` (más seguro/atómico).
    """
    payload = schemas.TransferCreate(
        sender_wallet_id=transaction.sender_wallet_id,
        receiver_wallet_id=transaction.receiver_wallet_id,
        amount=transaction.amount,
        fee=transaction.fee,
        reference_number=transaction.reference_number,
    )
    return create_transfer(payload, db)


@app.post("/transfers")
def create_transfer(transfer: schemas.TransferCreate, db: Session = Depends(get_db)):
    if transfer.sender_wallet_id == transfer.receiver_wallet_id:
        raise HTTPException(status_code=400, detail="El remitente y destinatario no pueden ser el mismo")

    amount: Decimal = transfer.amount
    fee: Decimal = transfer.fee
    total_debited: Decimal = amount + fee

    if total_debited <= 0:
        raise HTTPException(status_code=400, detail="Monto inválido")

    reference = transfer.reference_number or str(random.randint(1000000000, 9999999999))

    # Operación atómica + locks (evita doble gasto en concurrencia)
    with db.begin():
        sender = (
            db.query(models.Wallet)
            .filter(models.Wallet.id == transfer.sender_wallet_id)
            .with_for_update()
            .first()
        )
        receiver = (
            db.query(models.Wallet)
            .filter(models.Wallet.id == transfer.receiver_wallet_id)
            .with_for_update()
            .first()
        )

        if not sender:
            raise HTTPException(status_code=404, detail="Wallet remitente no encontrada")
        if not receiver:
            raise HTTPException(status_code=404, detail="Wallet destinataria no encontrada")

        if sender.currency != receiver.currency:
            raise HTTPException(status_code=400, detail="Las wallets deben tener la misma moneda (demo)")
        if sender.currency != transfer.currency:
            raise HTTPException(status_code=400, detail="Moneda de transferencia no coincide con la wallet")

        sender_balance = sender.balance or Decimal("0.00")
        if sender_balance < total_debited:
            raise HTTPException(status_code=400, detail="Saldo insuficiente")

        sender.balance = sender_balance - total_debited
        receiver.balance = (receiver.balance or Decimal("0.00")) + amount

        new_transaction = models.Transaction(
            sender_wallet_id=sender.id,
            receiver_wallet_id=receiver.id,
            amount=amount,
            exchange_rate=Decimal("1.00"),
            fee=fee,
            status="COMPLETADO",
            reference_number=reference,
        )
        db.add(new_transaction)

    db.refresh(new_transaction)
    return {
        "mensaje": "Transferencia realizada",
        "transaccion": schemas.TransactionOut.model_validate(new_transaction),
    }


@app.get("/transactions")
def list_transactions(db: Session = Depends(get_db)):
    txs = db.query(models.Transaction).all()
    return [schemas.TransactionOut.model_validate(t) for t in txs]


@app.get("/transactions/{transaction_id}/receipt")
def get_receipt(transaction_id: int, db: Session = Depends(get_db)):
    tx = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")

    sender = db.query(models.Wallet).filter(models.Wallet.id == tx.sender_wallet_id).first()
    receiver = db.query(models.Wallet).filter(models.Wallet.id == tx.receiver_wallet_id).first()
    if not sender or not receiver:
        raise HTTPException(status_code=500, detail="Transacción inconsistente (wallet faltante)")

    amount = tx.amount or Decimal("0.00")
    fee = tx.fee or Decimal("0.00")

    receipt = schemas.ReceiptOut(
        transaction_id=tx.id,
        reference_number=tx.reference_number or "",
        status=tx.status,
        created_at=tx.created_at,
        sender_wallet_id=sender.id,
        sender_account_number=sender.account_number,
        receiver_wallet_id=receiver.id,
        receiver_account_number=receiver.account_number,
        amount=amount,
        fee=fee,
        total_debited=amount + fee,
        currency=sender.currency,
    )
    return receipt
