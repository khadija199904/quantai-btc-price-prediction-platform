def test_register_success(client):
    response = client.post(
        "/auth/auth/register",
        json={"username": "alice", "password": "StrongPassword1!"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["username"] == "alice"
    assert "message" in body


def test_register_rejects_empty_fields(client):
    response = client.post(
        "/auth/auth/register",
        json={"username": "   ", "password": "password"},
    )
    assert response.status_code == 400


def test_register_rejects_duplicate_username(client):
    payload = {"username": "bob", "password": "Password123!"}
    first = client.post("/auth/auth/register", json=payload)
    assert first.status_code == 200

    second = client.post("/auth/auth/register", json=payload)
    assert second.status_code == 400


def test_login_success_returns_bearer_token(client):
    credentials = {"username": "trader1", "password": "SecurePassword!"}
    client.post("/auth/auth/register", json=credentials)

    response = client.post("/auth/auth/login", json=credentials)
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str)
    assert len(body["access_token"]) > 10


def test_login_rejects_wrong_password(client):
    client.post(
        "/auth/auth/register",
        json={"username": "trader2", "password": "CorrectPassword!"},
    )
    response = client.post(
        "/auth/auth/login",
        json={"username": "trader2", "password": "WrongPassword!"},
    )
    assert response.status_code == 401


def test_login_rejects_unknown_user(client):
    response = client.post(
        "/auth/auth/login",
        json={"username": "nobody", "password": "SomePassword!"},
    )
    assert response.status_code == 401

