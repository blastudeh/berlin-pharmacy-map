import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import box

from core.analysis import aggregate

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
def test_population_indicator(count, residents, expected):
    areas = gpd.GeoDataFrame(
        {"PLZ": ["10115"]},
        geometry=[box(0, 0, 1000, 1000)],
        crs="EPSG:25833",
    )

    points = pd.DataFrame(
        {"PLZ": ["10115"] * count}
    )

    population = pd.DataFrame(
        {"PLZ": ["10115"], "Einwohner": [residents]}
    )

    result = aggregate(
        points, areas, "PLZ",
        "Number per 10,000 residents",
        population,
    )

    value = result["value"].iloc[0]

    if expected is None:
        assert pd.isna(value)
    else:
        assert value == pytest.approx(expected)
