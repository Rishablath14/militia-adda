"""Loopback-only commentary server. Run from the project root."""
import io
import time
import wave
from functools import lru_cache
from threading import Lock
from typing import Literal

import numpy as np
import uvicorn
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from kokoro_onnx import Kokoro
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
origins = [f"http://{host}:{port}" for host in ("127.0.0.1", "localhost") for port in (4173, 4174)]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["POST"],
                   allow_headers=["Content-Type"])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
model = Kokoro(".voices/kokoro-v1.0.onnx", ".voices/voices-v1.0.bin")
lock = Lock()


class Line(BaseModel):
    text: str = Field(min_length=1, max_length=350)
    voice: Literal["hm_omega", "hm_psi", "hf_alpha", "hf_beta"]
    speed: float = Field(ge=0.7, le=1.35)


@lru_cache(maxsize=96)
def generate(text, voice, speed):
    samples, rate = model.create(text, voice=voice, speed=speed, lang="hi")
    data = io.BytesIO()
    with wave.open(data, "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "NONE"))
        wav.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    return data.getvalue()


@app.post("/voice")
def voice(line: Line, request: Request):
    if request.headers.get("origin") not in origins:
        raise HTTPException(403)
    text = " ".join(line.text.split())
    if not any(c.isalnum() for c in text):
        raise HTTPException(422)
    if not lock.acquire(timeout=1):
        raise HTTPException(503)
    try:
        start = time.monotonic()
        hits = generate.cache_info().hits
        audio = generate(text, line.voice, round(line.speed, 2))
        return Response(audio, media_type="audio/wav", headers={
            "Cache-Control": "no-store",
            "X-Cache": "hit" if generate.cache_info().hits > hits else "miss",
            "X-Render-Ms": str(round(1000 * (time.monotonic() - start))),
        })
    finally:
        lock.release()


@app.get("/lab")
def lab():
    return FileResponse("voice/lab.html")


app.mount("/", StaticFiles(directory="dist", html=True))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=4174)
