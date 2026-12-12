from datetime import datetime, timedelta

from api.models.btc_silver import BTCSilver


def _seed_btc_silver(db_session, count=5):
    """Insert sample BTCSilver rows ending near now so volume queries find them."""
    now = datetime.now().replace(microsecond=0)
    rows = []
    for i in range(count):
        ts = now - timedelta(minutes=(count - 1 - i))
        price = 64000.0 + i * 100.0
        rows.append(
            BTCSilver(
                open_time_ts=ts,
                open_price=price - 10.0,
                high_price=price + 20.0,
                low_price=price - 20.0,
                close_price=price,
                volume=10.0 + i * 2.0,
                returns=0.001,
                MA_5=price - 50.0,
                MA_10=price - 80.0,
                taker_ratio=0.55,
                target_close=price + 50.0,
            )
        )
    db_session.add_all(rows)
    db_session.commit()
    return rows


def test_analytics_summary_returns_404_when_empty(client):
    response = client.get("/analytics/summary")
    assert response.status_code == 404


def test_analytics_summary_returns_market_metrics(client, db_session):
    _seed_btc_silver(db_session, count=5)

    response = client.get("/analytics/summary")
    assert response.status_code == 200
    data = response.json()

    assert data["symbol"] == "BTCUSDT"
    assert data["current_price"] == 64400.0
    assert data["price_change_24h"] == 400.0
    assert abs(data["price_change_percent"] - (400.0 / 64000.0) * 100) < 1e-6
    assert data["volume_24h"] == 10.0 + 12.0 + 14.0 + 16.0 + 18.0


def test_analytics_trends_ordered_ascending_with_limit(client, db_session):
    _seed_btc_silver(db_session, count=5)

    response = client.get("/analytics/trends", params={"limit": 3})
    assert response.status_code == 200
    trends = response.json()

    assert len(trends) == 3
    prices = [item["close_price"] for item in trends]
    assert prices == [64200.0, 64300.0, 64400.0]


def test_analytics_volume_stats(client, db_session):
    _seed_btc_silver(db_session, count=5)

    response = client.get("/analytics/volume", params={"hours": 24})
    assert response.status_code == 200
    stats = response.json()

    assert stats["total_volume"] == 70.0
    assert stats["avg_volume"] == 14.0
    assert stats["max_volume"] == 18.0


def test_analytics_full_returns_combined_payload(client, db_session):
    _seed_btc_silver(db_session, count=4)

    response = client.get("/analytics/full")
    assert response.status_code == 200
    body = response.json()

    assert "summary" in body
    assert "trends" in body
    assert "volume_metrics" in body
    assert len(body["trends"]) == 4

