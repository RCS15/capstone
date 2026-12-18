FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH

# Library sistem untuk OpenCV / RapidOCR (ONNX Runtime)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# User non-root + folder kerja dengan izin tulis yang benar
RUN useradd -m -u 1000 user && \
    mkdir -p /home/user/app && \
    chown -R user:user /home/user/app

USER user
WORKDIR /home/user/app

# Install dependency Python (di-cache agar build ulang lebih cepat)
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Salin file runtime yang dibutuhkan (tanpa .env, venv, notebooks)
COPY --chown=user app ./app
COPY --chown=user models ./models
COPY --chown=user data ./data

EXPOSE 7860

# Otomatis memakai $PORT dari Railway/PaaS, atau fallback ke 7860 untuk VPS
CMD ["sh", "-c", "exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]