from unittest.mock import MagicMock, patch
import pytest


def _register_and_login(client, username="pred_user", password="Password123!"):
    client.post("/auth/auth/register", json={"username": username, "password": password})
    res = client.post("/auth/auth/login", json={"username": username, "password": password})
    return res.json()["access_token"]


def _build_mock_spark_and_model(current_price: float, predicted_price: float):
    mock_row = {"close_price": current_price, "open_time_ts": "2026-11-15 00:35:00"}

    mock_data_df = MagicMock()
    mock_data_df.select.return_value.collect.return_value = [mock_row]

    mock_spark = MagicMock()
    mock_spark.read.parquet.return_value.orderBy.return_value.limit.return_value = mock_data_df

    mock_pred_df = MagicMock()
    mock_pred_df.select.return_value.collect.return_value = [[predicted_price]]

    mock_model = MagicMock()
    mock_model.transform.return_value = mock_pred_df

    return mock_spark, mock_model


def test_predict_requires_authentication(client):
    response = client.post("/predict/predict")
    assert response.status_code == 401


def test_predict_rejects_invalid_token(client):
    response = client.post(
        "/predict/predict",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert response.status_code == 401


@pytest.mark.parametrize(
    "current_price,predicted_price,expected_signal",
    [
        (64000.0, 64320.0, "BUY"),
        (64000.0, 63680.0, "SELL"),
        (64000.0, 64000.0, "NEUTRAL"),
    ],
)
def test_predict_computes_trading_signals(
    client, current_price, predicted_price, expected_signal
):
    token = _register_and_login(client)
    mock_spark, mock_model = _build_mock_spark_and_model(current_price, predicted_price)

    with patch("api.routers.predict.spark", mock_spark), \
         patch("api.routers.predict.PipelineModel.load", return_value=mock_model):
        response = client.post(
            "/predict/predict",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "success"
    assert body["current_price"] == current_price
    assert body["prediction"] == predicted_price
    assert body["signal"] == expected_signal
    assert body["variation_dollar"] == round(predicted_price - current_price, 2)
    assert body["variation_pct"] == round(
        ((predicted_price - current_price) / current_price) * 100, 2
    )


def test_predict_handles_model_load_error(client):
    token = _register_and_login(client)

    with patch("api.routers.predict.PipelineModel.load", side_effect=RuntimeError("model missing")):
        response = client.post(
            "/predict/predict",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "error"
    assert "model missing" in body["detail"]

