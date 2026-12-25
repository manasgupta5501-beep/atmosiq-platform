from app.pollution.aqi import compute_cpcb_naqi, compute_sub_index, get_category
from app.health.advisory import build_health_advisory


def test_cpcb_pm25_breakpoints():
    assert compute_sub_index("pm25", 0) == 0
    assert compute_sub_index("pm25", 30) == 50
    assert compute_sub_index("pm25", 60) == 100
    assert compute_sub_index("pm25", 90) == 200
    assert compute_sub_index("pm25", 120) == 300
    assert compute_sub_index("pm25", 250) == 400


def test_cpcb_naqi_max_subindex():
    res = compute_cpcb_naqi({"pm25": 90, "pm10": 80, "no2": 30})
    assert res["aqi"] == 200
    assert res["dominant_pollutant"] == "pm25"
    assert res["category"] == "Moderate"
    assert res["is_partial_index"] is False


def test_health_advisory_sensitivity():
    adv = build_health_advisory(aqi=160, pm25=78, group="asthma")
    assert adv["effective_score"] > 160
    assert len(adv["precautions"]) >= 1
    assert get_category(160) == "Moderate"
