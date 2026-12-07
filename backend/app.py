from contextlib import asynccontextmanager
from typing import Optional, Union
import logging
import pickle
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[logging.FileHandler("app.log"), logging.StreamHandler()],
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    with Path(__file__).with_name("model.pkl").open("rb") as f:
        app.state.bundle = pickle.load(f)
    logger.info("Model loaded successfully")
    yield
    app.state.bundle = None
    logger.info("Model unloaded")


app = FastAPI(lifespan=lifespan)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/predict")
def predict(payload: dict[str, Optional[Union[float, str]]]):
    bundle = app.state.bundle
    if bundle is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    columns = bundle["columns"]
    unit_cols = set(bundle["unit_cols"])

    unknown = set(payload) - set(columns)
    if unknown:
        logger.warning("Ignoring keys the model doesn't use: %s", sorted(unknown))

    # One row in the training column order; missing or null answers become NaN
    X = pd.DataFrame([{c: payload.get(c) for c in columns}], columns=columns)
    for c in columns:
        if c in unit_cols:
            X[c] = X[c].astype(object).where(X[c].notna(), np.nan)
        else:
            X[c] = pd.to_numeric(X[c], errors="coerce")

    prob = float(bundle["model"].predict_proba(X)[0, 1])
    logger.info("Prediction made (%d answers received)", sum(v is not None for v in payload.values()))

    return {
        "probability": round(prob, 4),
        "flagged": prob >= bundle["threshold"],
        "threshold": bundle["threshold"],
    }
