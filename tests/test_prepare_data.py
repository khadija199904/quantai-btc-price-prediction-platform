from datetime import datetime, timedelta
import pytest

from ml.scripts.silver.prepare_ml import prepare_ml_data


@pytest.fixture
def silver_data(spark):
    base_time = datetime(2024, 1, 1, 10, 0, 0)
    data = [
        {
            "open_time_ts": base_time + timedelta(minutes=i),
            "open_price": 45000.0 + i,
            "high_price": 55500.0 + i,
            "low_price": 30900.0 + i,
            "close_price": 45400.0 + i,
            "volume": 2000.0,
            "taker_buy_base_volume": 1200.0,
        }
        for i in range(20)
    ]
    return spark.createDataFrame(data)


def test_prepare_ml_data_assembler(spark, silver_data):
    features = ["returns", "MA_5", "MA_10", "taker_ratio"]
    _, _, assembler = prepare_ml_data(silver_data, features_cols=features)

    assert assembler.getInputCols() == features
    assert assembler.getOutputCol() == "features"
    assert assembler.getHandleInvalid() == "skip"


def test_prepare_ml_data_columns(spark, silver_data):
    train_df, test_df, _ = prepare_ml_data(silver_data)

    assert "time_index" in train_df.columns

    first_row = train_df.orderBy("open_time_ts").first()
    assert first_row["time_index"] == 1

    total_original = silver_data.count()
    assert train_df.count() + test_df.count() == total_original


def test_prepare_ml_data_chronological_split_no_leakage(spark, silver_data):
    train_df, test_df, _ = prepare_ml_data(silver_data)

    assert train_df.count() == 16  # 80% of 20
    assert test_df.count() == 4    # 20% of 20

    max_train_ts = train_df.agg({"open_time_ts": "max"}).collect()[0][0]
    min_test_ts = test_df.agg({"open_time_ts": "min"}).collect()[0][0]
    assert max_train_ts < min_test_ts
