# FinCore Analytics Service — Precision Financial Math & Risk Engine

Python 3.11 & FastAPI microservice dedicated to exact decimal financial computations and statistical fraud/anomaly detection.

## Key Capabilities
* **Exact Decimal Engine (`app/calculator.py`):** Uses Python `decimal.Decimal` (`ROUND_HALF_UP`) for IMPS/NEFT fee + 18% GST breakdowns, simple interest, and reducing-balance loan EMI schedules without floating-point drift.
* **Statistical Risk & Anomaly Scoring (`app/risk_engine.py`):** Uses NumPy and Pandas to compute transaction Z-scores, detect velocity bursts, and generate synthetic batch risk reports.

## Setup, Run & Test
```bash
python -m venv venv
venv\Scripts\activate          # Windows (use `source venv/bin/activate` on Linux/macOS)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # Docs at http://localhost:8000/docs
pytest -v                                   # Runs 7/7 precision & risk unit tests