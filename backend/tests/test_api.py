import os
import unittest
from unittest.mock import patch
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database import get_session
from app.main import app
from app.models import Opportunity


class HealthTests(unittest.TestCase):
    def test_health_does_not_require_database_url(self) -> None:
        with patch.dict(os.environ, {}, clear=True), TestClient(app) as client:
            response = client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_create_rejects_invalid_input(self) -> None:
        app.dependency_overrides[get_session] = lambda: None
        try:
            with TestClient(app) as client:
                for payload in ({}, {"title": "   "}, {"title": 42}, {"title": "Role", "status": "applied"}):
                    with self.subTest(payload=payload):
                        self.assertEqual(client.post("/api/opportunities", json=payload).status_code, 422)
        finally:
            app.dependency_overrides.pop(get_session, None)

    def test_cors_preflight_allows_json_post(self) -> None:
        with TestClient(app) as client:
            response = client.options(
                "/api/opportunities",
                headers={
                    "Origin": "http://localhost:5173",
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "http://localhost:5173")


@unittest.skipUnless(os.environ.get("DATABASE_URL"), "DATABASE_URL is required")
class OpportunityTests(unittest.TestCase):
    def test_create_and_retrieve_opportunity(self) -> None:
        engine = create_engine(os.environ["DATABASE_URL"])
        try:
            with engine.connect() as connection:
                transaction = connection.begin()
                try:
                    def test_session():
                        with Session(bind=connection) as session:
                            yield session

                    app.dependency_overrides[get_session] = test_session
                    try:
                        with TestClient(app) as client:
                            response = client.post(
                                "/api/opportunities",
                                json={"title": "  Software Engineer  ", "company_name": " Example Co ", "source": "   "},
                            )
                            self.assertEqual(response.status_code, 201)
                            created = response.json()
                            UUID(created["id"])
                            self.assertEqual(created["title"], "Software Engineer")
                            self.assertEqual(created["company_name"], "Example Co")
                            self.assertIsNone(created["source"])
                            self.assertEqual(created["status"], "discovered")
                            self.assertTrue(created["created_at"])
                            self.assertTrue(created["updated_at"])
                            listed = client.get("/api/opportunities")
                            self.assertEqual(listed.status_code, 200)
                            self.assertIn(created, listed.json())

                            minimal = client.post("/api/opportunities", json={"title": "Another role"})
                            self.assertEqual(minimal.status_code, 201)
                            self.assertIsNone(minimal.json()["company_name"])
                            self.assertIsNone(minimal.json()["source"])
                    finally:
                        app.dependency_overrides.pop(get_session, None)
                finally:
                    transaction.rollback()
        finally:
            engine.dispose()

    def test_persisted_opportunity_response(self) -> None:
        engine = create_engine(os.environ["DATABASE_URL"])
        try:
            with engine.connect() as connection:
                transaction = connection.begin()
                try:
                    with Session(bind=connection) as session:
                        opportunity = Opportunity(title="Example role")
                        session.add(opportunity)
                        session.flush()
                        opportunity_id = opportunity.id
                        session.expire_all()

                        def test_session():
                            yield session

                        app.dependency_overrides[get_session] = test_session
                        try:
                            with TestClient(app) as client:
                                response = client.get("/api/opportunities")
                        finally:
                            app.dependency_overrides.pop(get_session, None)

                        self.assertEqual(response.status_code, 200)
                        rows = [row for row in response.json() if row["id"] == str(opportunity_id)]
                        self.assertEqual(len(rows), 1)
                        row = rows[0]
                        self.assertEqual(UUID(row["id"]), opportunity_id)
                        self.assertEqual(row["title"], "Example role")
                        self.assertIsNone(row["company_name"])
                        self.assertEqual(row["status"], "discovered")
                        self.assertIsNone(row["source"])
                        self.assertIsNotNone(row["created_at"])
                        self.assertIsNotNone(row["updated_at"])
                        self.assertIsNotNone(session.scalar(select(Opportunity).where(Opportunity.id == opportunity_id)))
                finally:
                    transaction.rollback()
        finally:
            engine.dispose()
