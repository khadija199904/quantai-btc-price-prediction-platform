from types import SimpleNamespace
from jose import jwt

from api.core.config import SECRET_KEY
from api.core.security import create_token, password_hash, verify_password_hash


def test_password_hash_is_not_plaintext():
    hashed = password_hash("SuperSecret123!")
    assert hashed != "SuperSecret123!"
    assert hashed.startswith("$argon2")


def test_verify_password_hash_valid_and_invalid():
    hashed = password_hash("MyP@ssword99")
    assert verify_password_hash("MyP@ssword99", hashed) is True
    assert verify_password_hash("WrongPassword", hashed) is False


def test_create_token_encodes_user_id():
    fake_user = SimpleNamespace(id=42)
    token = create_token(fake_user)
    decoded = jwt.decode(token, key=SECRET_KEY, algorithms=["HS256"])
    assert decoded["id"] == 42

