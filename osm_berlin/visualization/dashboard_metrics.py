"""Presentation helpers; geographical indicators remain in the existing domain."""

import pandas as pd


def tag_present(values):
    """Treat only nonblank OSM tags as recorded information."""
    return values.astype('string').fillna('').str.strip().ne('')


def summarize(points, areas):
    """Summarize the current map selection, including zero-count areas."""
    total = int(areas['count'].sum())
    return {
        'mapped': total,
        'areas': len(areas),
        'zero_areas': int(areas['count'].eq(0).sum()),
        'hours_recorded': int(tag_present(points['opening_hours']).sum()),
        'wheelchair_yes': int(points['wheelchair'].astype('string').fillna('')
                              .str.strip().str.lower().eq('yes').sum()),
    }


def ranking(areas, key):
    """Keep zero values, sort high to low, and put unavailable rates last."""
    return areas.sort_values(['value', key], ascending=[False, True], na_position='last')


def column_heights(values, max_height=6500):
    """Scale each nonnegative value linearly to a shared visual maximum."""
    values = pd.to_numeric(values, errors='coerce')
    valid = values.where(values.ge(0))
    ceiling = valid.max()
    if pd.isna(ceiling) or ceiling == 0:
        return valid * 0
    return valid / ceiling * max_height
