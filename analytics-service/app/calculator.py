from decimal import Decimal, ROUND_HALF_EVEN, getcontext
from typing import List, Dict

# Set high internal precision for intermediate exponents/divisions
getcontext().prec = 28

TWO_PLACES = Decimal("0.01")
GST_RATE = Decimal("0.18")  # 18% GST on financial service fees


def quantize_money(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_EVEN)


def calculate_transfer_fee(amount_str: str, rail: str) -> Dict[str, str]:
    principal = quantize_money(Decimal(amount_str))
    if principal <= Decimal("0.00"):
        raise ValueError("Transfer amount must be greater than 0.00")

    if rail == "INTERNAL":
        base_fee = Decimal("0.00")
    elif rail == "NEFT":
        base_fee = Decimal("2.50") if principal <= Decimal("10000.00") else Decimal("5.00")
    elif rail == "RTGS":
        base_fee = Decimal("25.00")
    else:  # IMPS tiered fee: 0.25% capped between ₹5 and ₹50
        raw_fee = principal * Decimal("0.0025")
        base_fee = min(max(quantize_money(raw_fee), Decimal("5.00")), Decimal("50.00"))

    gst = quantize_money(base_fee * GST_RATE)
    total_fee = quantize_money(base_fee + gst)
    net_debit = quantize_money(principal + total_fee)

    return {
        "principal_amount": f"{principal:.2f}",
        "transfer_rail": rail,
        "platform_fee": f"{base_fee:.2f}",
        "gst_amount": f"{gst:.2f}",
        "total_fee": f"{total_fee:.2f}",
        "net_debit_amount": f"{net_debit:.2f}",
        "rounding_mode": "ROUND_HALF_EVEN",
    }


def calculate_interest_accrual(
    principal_str: str, rate_str: str, days: int, compounding: str
) -> Dict[str, str]:
    principal = quantize_money(Decimal(principal_str))
    annual_rate = Decimal(rate_str) / Decimal("100")
    days_dec = Decimal(str(days))
    year_basis = Decimal("365")

    if compounding == "SIMPLE":
        raw_interest = principal * annual_rate * (days_dec / year_basis)
        interest = quantize_money(raw_interest)
    elif compounding == "DAILY":
        daily_rate = annual_rate / year_basis
        maturity_raw = principal * ((Decimal("1") + daily_rate) ** days)
        interest = quantize_money(maturity_raw - principal)
    else:  # MONTHLY
        months = days_dec / Decimal("30")
        monthly_rate = annual_rate / Decimal("12")
        maturity_raw = principal * ((Decimal("1") + monthly_rate) ** months)
        interest = quantize_money(maturity_raw - principal)

    maturity = quantize_money(principal + interest)

    return {
        "principal": f"{principal:.2f}",
        "annual_rate_percent": f"{Decimal(rate_str):.2f}",
        "days": days,
        "compounding": compounding,
        "interest_earned": f"{interest:.2f}",
        "maturity_amount": f"{maturity:.2f}",
    }


def calculate_emi_schedule(
    principal_str: str, rate_str: str, tenure_months: int
) -> Dict:
    principal = quantize_money(Decimal(principal_str))
    annual_rate = Decimal(rate_str) / Decimal("100")
    monthly_rate = annual_rate / Decimal("12")

    if monthly_rate == Decimal("0"):
        emi = quantize_money(principal / Decimal(str(tenure_months)))
    else:
        factor = (Decimal("1") + monthly_rate) ** tenure_months
        emi_raw = (principal * monthly_rate * factor) / (factor - Decimal("1"))
        emi = quantize_money(emi_raw)

    balance = principal
    schedule: List[Dict[str, str | int]] = []
    total_interest = Decimal("0.00")
    total_paid = Decimal("0.00")

    for month in range(1, tenure_months + 1):
        interest_part = quantize_money(balance * monthly_rate)
        if month == tenure_months:
            # Final installment clears exact remaining principal to prevent 1-paisa drift
            principal_part = balance
            current_emi = quantize_money(principal_part + interest_part)
        else:
            current_emi = emi
            principal_part = quantize_money(current_emi - interest_part)

        balance = quantize_money(balance - principal_part)
        total_interest = quantize_money(total_interest + interest_part)
        total_paid = quantize_money(total_paid + current_emi)

        schedule.append(
            {
                "month": month,
                "emi": f"{current_emi:.2f}",
                "principal_component": f"{principal_part:.2f}",
                "interest_component": f"{interest_part:.2f}",
                "remaining_balance": f"{balance:.2f}",
            }
        )

    return {
        "principal": f"{principal:.2f}",
        "annual_rate_percent": f"{Decimal(rate_str):.2f}",
        "tenure_months": tenure_months,
        "monthly_emi": f"{emi:.2f}",
        "total_interest_payable": f"{total_interest:.2f}",
        "total_payment": f"{total_paid:.2f}",
        "schedule": schedule,
    }