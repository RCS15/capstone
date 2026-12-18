FROM python:3.11-slim

# Hindari file .pyc dan pastikan log langsung tampil di tab Logs
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Dependency sistem untuk OpenCV / RapidOCR (ONNX Runtime)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Jalankan sebagai user non-root UID 1000 (standar Hugging Face Spaces)
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH

WORKDIR $HOME/app

# Install dependency Python
COPY --chown=user requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Salin hanya file yang dibutuhkan saat server berjalan
COPY --chown=user app ./app
COPY --chown=user models ./models
COPY --chown=user data ./data

# Port standar Hugging Face Spaces
EXPOSE 7860

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]