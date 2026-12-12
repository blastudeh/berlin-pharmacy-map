import pandas as pd
import pytest

from osm_berlin.geo_analysis.domain.indicators import (
    per_10k_residents,
    per_km2,
)

@pytest.mark.parametrize(
    "count,residents,expected",
    [
        (50, 10000, 50.0),
        (0, 10000, 0.0),
        (3, 500, 60.0),
        (3, 499, None),
        (3, 0, None),
        (3, float("nan"), None),
    ],
)
def test_per_10k_residents(count, residents, expected):
    result = per_10k_residents(
        pd.Series([count]),
        pd.Series([residents]),
    ).iloc[0]

    if expected is None:
        assert pd.isna(result)
    else:
        assert result == pytest.approx(expected)

@pytest.mark.parametrize(
    "count,area,expected",
    [
        (10, 2, 5.0),
        (0, 2, 0.0),
        (10, 0, None),
        (10, -1, None),
        (10, float("nan"), None),
    ],
)
def test_per_km2(count, area, expected):
    result = per_km2(
        pd.Series([count]),
        pd.Series([area]),
    ).iloc[0]

    if expected is None:
        assert pd.isna(result)
    else:
        assert result == pytest.approx(expected)
