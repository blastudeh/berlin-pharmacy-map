"""Domain calculations for geographical indicators."""

import pandas as pd

PER_RESIDENTS = 10_000

def per_10k_residents(
    count: pd.Series,
    residents: pd.Series,
    min_residents: int = 500,
) -> pd.Series:
    """Calculate objects per 10,000 residents."""
    return PER_RESIDENTS * count / residents.where(
        residents >= min_residents
    )

def per_km2(
    count: pd.Series,
    area_km2: pd.Series,
) -> pd.Series:
    """Calculate objects per square kilometer."""
    return count / area_km2.where(area_km2 > 0)
