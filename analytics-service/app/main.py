from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from decimal import InvalidOperation

from app.schemas import (
    FeeRequest,
    FeeResponse,
    InterestRequest,
    InterestResponse,
    EmiRequest,
    EmiResponse,
)
from app.calculator import (
    calculate_transfer_fee,
    calculate_interest_accrual,
    calculate_emi_schedule,
)

app = FastAPI(
    title="FinCore Financial Math & Analytics Engine",
    version="1.0.0",
    description="Exact Decimal financial calculation microservice for FinCore",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "OK", "service": "fincore-python-financial-engine"}


@app.post("/api/finance/calculate-fee", response_model=FeeResponse)
def get_transfer_fee(payload: FeeRequest):
    try:
        return calculate_transfer_fee(payload.amount, payload.transfer_rail)
    except (InvalidOperation, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/finance/calculate-interest", response_model=InterestResponse)
def get_interest(payload: InterestRequest):
    try:
        return calculate_interest_accrual(
            payload.principal,
            payload.annual_rate_percent,
            payload.days,
            payload.compounding,
        )
    except (InvalidOperation, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/finance/calculate-emi", response_model=EmiResponse)
def get_emi(payload: EmiRequest):
    try:
        return calculate_emi_schedule(
            payload.principal,
            payload.annual_rate_percent,
            payload.tenure_months,
        )
    except (InvalidOperation, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))