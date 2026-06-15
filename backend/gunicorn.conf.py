"""Gunicorn production configuration."""
import os
import multiprocessing

bind = f"0.0.0.0:{os.environ.get('PORT', '5000')}"
# Inference is I/O bound (waiting on the FASHN API); gthread keeps workers responsive.
workers = int(os.environ.get("WEB_CONCURRENCY", max(2, multiprocessing.cpu_count())))
worker_class = "gthread"
threads = int(os.environ.get("GUNICORN_THREADS", "4"))
timeout = int(os.environ.get("GUNICORN_TIMEOUT", "180"))  # tryon-max @ 4K can take ~120s
graceful_timeout = 30
keepalive = 5
max_requests = 1000
max_requests_jitter = 100
accesslog = "-"
errorlog = "-"
loglevel = os.environ.get("LOG_LEVEL", "info")
