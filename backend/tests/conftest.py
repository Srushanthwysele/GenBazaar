import os

os.environ["GENMART_DATABASE_URL"] = "sqlite://"
os.environ["GENMART_JWT_SECRET"] = "test-secret-key-with-at-least-32-characters"

import pytest
from fastapi.testclient import TestClient

from src.database.base import Base
from src.database.session import engine
from src.main import app


@pytest.fixture(autouse=True)
def reset_database() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
