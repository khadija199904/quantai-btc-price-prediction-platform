from unittest.mock import MagicMock, patch

from ml.scripts.bronze.data_injection import data_collection


def test_data_collection_returns_none_on_http_error():
    mock_resp = MagicMock()
    mock_resp.status_code = 500

    with patch("ml.scripts.bronze.data_injection.requests.get", return_value=mock_resp):
        result = data_collection()

    assert result is None


def test_data_collection_parses_binance_klines_and_types():
    sample_klines = [
        [
            1769116080000,
            "89500.00",
            "89548.00",
            "89500.00",
            "89547.99",
            "1.30879",
            1769116139999,
            "117172.79",
            1263,
            "0.91681",
            "82078.29",
            "0",
        ],
        [
            1769116140000,
            "89547.99",
            "89568.45",
            "89547.99",
            "89568.44",
            "1.67270",
            1769116199999,
            "149803.18",
            718,
            "1.37506",
            "123148.68",
            "0",
        ],
    ]

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = sample_klines

    with patch("ml.scripts.bronze.data_injection.requests.get", return_value=mock_resp), \
         patch("pyspark.sql.DataFrameWriter.parquet") as mock_write:
        df = data_collection()

    assert df is not None
    assert df.count() == 2
    assert "open_time_ts" in df.columns
    assert "close_time_ts" in df.columns
    assert df.schema["close_price"].dataType.simpleString() == "double"
    assert df.schema["volume"].dataType.simpleString() == "double"
    assert df.schema["open_time_ts"].dataType.simpleString() == "timestamp"
    mock_write.assert_called_once_with("data/bronze/binance_gold.parquet")

