FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8000
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr-eng tesseract-ocr && apt-get clean && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip check
COPY sentinel_ai sentinel_ai
COPY policies policies
COPY static static
RUN useradd -m sentinel && mkdir data && chown sentinel data
ENV SENTINEL_DB=/app/data/sentinel.sqlite3
USER sentinel
EXPOSE 8000
HEALTHCHECK CMD python -c "import httpx,os;httpx.get('http://127.0.0.1:'+os.getenv('PORT')+'/health').raise_for_status()"
CMD ["sh","-c","exec uvicorn sentinel_ai.main:app --host 0.0.0.0 --port $PORT --no-access-log"]
