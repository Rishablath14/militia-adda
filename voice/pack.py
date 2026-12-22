"""Render the lab's twenty examples into a local WAV pack."""
import ast
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from server import generate

source = Path("voice/lab.html").read_text()
calls = ast.literal_eval(source.split("const calls=", 1)[1].split("const partner=", 1)[0])
voices = ["hm_omega", "hm_psi", "hf_alpha", "hf_beta"]
with ZipFile(".voices/hindi-sampler.zip", "w", ZIP_DEFLATED) as pack:
    for i, (title, line) in enumerate(calls):
        speaker = voices[i % len(voices)]
        pack.writestr(f"{i+1:02} {title} - {speaker}.wav", generate(line, speaker, 1.0))
