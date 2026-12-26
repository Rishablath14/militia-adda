"""Local Militia TV host. Only the built app is served."""
import io
import os
from functools import lru_cache
from pathlib import Path
from threading import Lock
from typing import Literal

os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_IMPLICIT_TOKEN="1")
import numpy as np
import soundfile as sf
import torch
import uvicorn
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from kokoro import KModel, KPipeline
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

root = Path(__file__).resolve().parents[1]
assets = root / "private/kokoro"
torch.set_num_threads(4)
repo = "hexgrad/Kokoro-82M"
model = KModel(repo_id=repo, config=str(assets / "config.json"),
               model=str(assets / "kokoro-v1_0.pth")).eval()
pipeline = KPipeline(lang_code="h", repo_id=repo, model=model, device="cpu")
packs = {v: torch.from_numpy(np.load(assets / f"{v}.npy")).float().reshape(-1, 1, 256)
         for v in ("hm_omega", "hf_beta")}
# Speed and pitch offsets (semitones) across each call.
profiles = {
    "score": (1.19, [-1, -.3, -1, .2, -.9]),
    "attack": (1.32, [.2, 2, .6, 1.4]),
    "swing": (1.28, [2.5, 1, .2, 1.8, .2]),
    "pressure": (1.24, [1.8, .3, -.2, 1, 2.1]),
    "finish": (1.17, [1.5, 3.3, 1.2, .8, 2.4, .1]),
    "chill": (1.08, [0]),
}
lock = Lock()


@lru_cache(maxsize=96)
def render(text, voice, stage, rate):
    speed, curve = profiles[stage]

    def emphasis(module, args):
        x, pitch, noise, style = args
        steps = np.interp(np.linspace(0, len(curve)-1, pitch.shape[-1]),
                          np.arange(len(curve)), curve)
        return x, pitch * pitch.new_tensor(2 ** (steps / 12)), noise, style

    # One synthesis at a time so pitch settings cannot leak between calls.
    hook = model.decoder.register_forward_pre_hook(emphasis)
    try:
        with torch.inference_mode():
            audio = torch.cat([piece.audio for piece in pipeline(
                text, voice=packs[voice], speed=min(1.35, speed * rate / .96)
            )]).numpy().flatten()
    finally:
        hook.remove()
    voiced = np.flatnonzero(abs(audio) > .005)
    if not voiced.size or not np.isfinite(audio).all():
        raise HTTPException(422)
    audio = audio[max(0, voiced[0]-480):voiced[-1]+960].copy()
    fade = np.linspace(0, 1, min(120, len(audio)//2))
    if fade.size:
        audio[:len(fade)] *= fade
        audio[-len(fade):] *= fade[::-1]
    output = io.BytesIO()
    sf.write(output, audio, 24000, format="WAV")
    return output.getvalue()


class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    voice: Literal["hm_omega", "hf_beta"]


class LegacyLine(Speech):
    # Older offline tabs send the final speed, already adjusted for urgency.
    speed: float = Field(ge=.7, le=1.35)


class Line(Speech):
    stage: Literal["score", "attack", "swing", "pressure", "finish", "chill"]
    rate: float = Field(ge=.7, le=1.25)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


SITE = "https://mini-team-divider.netlify.app"
app.add_middleware(CORSMiddleware, allow_origins=[SITE],
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.get("/voice/status")
def status():
    return Response("militia-kokoro-v1", headers={"Cache-Control": "no-store"})


@app.post("/voice")
def speak(line: Line | LegacyLine, request: Request):
    if request.headers.get("origin") not in (SITE, "http://" + request.headers["host"]):
        raise HTTPException(403)
    text = " ".join(line.text.split())
    if not any(c.isalnum() for c in text):
        raise HTTPException(422)
    if not lock.acquire(timeout=1):
        raise HTTPException(503)
    try:
        hits = render.cache_info().hits
        if isinstance(line, LegacyLine):
            stage = "score"
            rate = line.speed * .96 / profiles[stage][0]
        else:
            stage, rate = line.stage, round(line.rate, 2)
        data = render(text, line.voice, stage, rate)
        cached = render.cache_info().hits > hits
        return Response(data, media_type="audio/wav", headers={
            "Cache-Control": "no-store", "X-Cache": "hit" if cached else "miss"})
    finally:
        lock.release()


app.mount("/", StaticFiles(directory=root / "dist", html=True))
if __name__ == "__main__":
    render("मैच शुरू हो गया!", "hm_omega", "score", .96)
    uvicorn.run(app, host="127.0.0.1", port=4174)
