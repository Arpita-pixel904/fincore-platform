from app.calculator import (
    calculate_transfer_fee,
    calculate_interest_accrual,
    calculate_emi_schedule,
)


def test_imps_fee_and_gst_precision():
    res = calculate_transfer_fee("10000.00", "IMPS")
    assert res["platform_fee"] == "25.00"
    assert res["gst_amount"] == "4.50"
    assert res["total_fee"] == "29.50"
    assert res["net_debit_amount"] == "10029.50"


def test_internal_transfer_zero_fee():
    res = calculate_transfer_fee("50000.00", "INTERNAL")
    assert res["total_fee"] == "0.00"
    assert res["net_debit_amount"] == "50000.00"


def test_simple_interest_exact_rounding():
    res = calculate_interest_accrual("100000.00", "7.30", 100, "SIMPLE")
    assert res["interest_earned"] == "2000.00"
    assert res["maturity_amount"] == "102000.00"


def test_emi_schedule_zero_final_balance():
    res = calculate_emi_schedule("100000.00", "12.00", 12)
    assert len(res["schedule"]) == 12
    assert res["schedule"][-1]["remaining_balance"] == "0.00"