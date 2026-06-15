# ---- VOSKI backend (Flask + gunicorn) ----
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    FLASK_APP=manage.py

WORKDIR /app

# System deps for psycopg2 + Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential libpq-dev libjpeg62-turbo-dev zlib1g-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY . .

# Run as non-root
RUN useradd -m appuser && mkdir -p uploads results && chown -R appuser:appuser /app
USER appuser

EXPOSE 5000

# Apply migrations then start gunicorn
CMD ["sh", "-c", "flask db upgrade || flask init-db; gunicorn -c gunicorn.conf.py wsgi:app"]
