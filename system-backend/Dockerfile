FROM python:3.11-slim@sha256:9534e5a8e315485d4061ed659af0fd78a284c015f9b73661b41d6bab25604534

WORKDIR /app

# Install runtime dependencies.
RUN apt-get update && apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# The build context is the repository root so the backend can carry the
# database access layer it imports at runtime instead of mounting source code.
COPY system-backend/requirements.lock .
RUN pip install --no-cache-dir --only-binary=:all: -r requirements.lock && \
    rm -rf /var/lib/apt/lists/* /root/.cache /tmp/*

# Copy only immutable runtime source. Persistent data is mounted separately.
COPY system-backend/ .
COPY database/*.py ./database/
COPY utils/*.py ./utils/

ARG RELEASE_GIT_SHA=unknown
ARG RELEASE_BUILD_DATE=unknown
LABEL org.opencontainers.image.revision=$RELEASE_GIT_SHA
LABEL org.opencontainers.image.created=$RELEASE_BUILD_DATE
LABEL org.opencontainers.image.title="oioption-system-backend"

ENV PROJECT_ROOT=/app
ENV DATABASE_URL=sqlite:////app/data/optiondb.sqlite3
ENV PYTHONPATH=/app
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

EXPOSE 8001

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
