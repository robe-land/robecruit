# Robecruit backend

This FastAPI service uses Python 3.13 and uv. Start the local PostgreSQL
service as described in the root README. From this directory, run:

```fish
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

The health endpoint is available at http://127.0.0.1:8000/api/health.
The persisted opportunities endpoint is at http://127.0.0.1:8000/api/opportunities.
Use `POST /api/opportunities` with a JSON body containing a nonblank `title`
and optional `company_name` and `source` to create an opportunity.
Set `DATABASE_URL` in the local environment before running migrations. Keep
database credentials and environment files out of source control.

`CORS_ORIGIN` specifies the allowed browser origin and defaults to
`http://localhost:5173`. To override it in Fish, for example:

```fish
set -x CORS_ORIGIN http://localhost:5173
uv run uvicorn app.main:app --reload
```

The `.env.example` file documents settings; it is not loaded automatically.
The health endpoint does not require a database connection. The opportunities
endpoint requires `DATABASE_URL` and a database migrated to the latest revision.
`updated_at` is updated when changes are made through SQLAlchemy; direct SQL
updates must maintain it separately.

Run the API checks against a migrated development database with
`uv run python -m unittest discover -s tests`. The database test uses a
transaction that is rolled back.
