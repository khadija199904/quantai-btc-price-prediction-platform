from datetime import datetime, timedelta
from unittest.mock import patch
import pytest

from ml.scripts.silver.clean_to_silver import clean_to_silver


@pytest.fixture
def sample_data(spark):
    base_time = datetime(2024, 1, 1, 10, 0, 0)
    data = [
        {
            "open_time_ts": base_time + timedelta(minutes=i),
            "open_price": 29000.0 + i,
            "high_price": 29500.0 + i,
            "low_price": 28900.0 + i,
            "close_price": 29400.0 + i,
            "volume": 1000.0,
            "taker_buy_base_volume": 600.0,
        }
        for i in range(20)
    ]
    return spark.createDataFrame(data)


def test_clean_to_silver_creates_expected_features_and_values(spark, sample_data):
    with patch("ml.scripts.silver.clean_to_silver.os.path.exists", return_value=True), \
         patch("pyspark.sql.DataFrameReader.parquet", return_value=sample_data), \
         patch("pyspark.sql.DataFrameWriter.parquet"), \
         patch("pyspark.sql.DataFrameWriter.jdbc"):
        assert sample_data.schema["open_time_ts"].dataType.simpleString() == "timestamp"

        df_result = clean_to_silver()

        expected_columns = ["returns", "MA_5", "MA_10", "taker_ratio", "target_close"]
        for col_name in expected_columns:
            assert col_name in df_result.columns

        # 20 rows minus first row (lag=1 null) minus last 10 rows (lead=10 null) = 9 valid rows
        rows = df_result.orderBy("open_time_ts").collect()
        assert len(rows) == 9

        first = rows[0]
        assert abs(first["taker_ratio"] - 0.6) < 1e-6
        assert first["target_close"] == first["close_price"] + 10.0
        assert first["returns"] > 0


def test_clean_to_silver_returns_none_when_bronze_missing():
    with patch("ml.scripts.silver.clean_to_silver.os.path.exists", return_value=False):
        assert clean_to_silver() is None
