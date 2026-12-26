"""Fetch verified Kokoro assets once. Keep only the two Hindi speaker packs."""
import hashlib
import shutil
import tempfile
import urllib.request
from pathlib import Path

import numpy as np

dest = Path(__file__).resolve().parents[1] / "private/kokoro"
dest.mkdir(parents=True, exist_ok=True)
base = "https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/"
bank = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"


def fetch(url, checksum, folder):
    target = folder / url.split("/")[-1]
    with urllib.request.urlopen(url, timeout=120) as source, target.open("wb") as output:
        shutil.copyfileobj(source, output)
    with target.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != checksum:
            raise ValueError(f"Unexpected checksum for {target.name}")
    return target


with tempfile.TemporaryDirectory(dir=dest) as temp:
    folder = Path(temp)
    model = fetch(base+"kokoro-v1_0.pth", "496dba118d1a58f5f3db2efc88dbdc216e0483fc89fe6e47ee1f2c53f18ad1e4", folder)
    config = fetch(base+"config.json", "5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f", folder)
    voices = fetch(bank, "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d", folder)
    with np.load(voices) as data:
        for code in ("hm_omega", "hf_beta"):
            np.save(folder / code, data[code])
    for file in (model, config, *folder.glob("*.npy")):
        file.replace(dest / file.name)
