"""Independent, deterministic decision-support metrics; no I/O or app imports."""
import math
import re


def finite(value):
    return value is not None and math.isfinite(float(value))


def scenario(count, population, added, minimum=500):
    """Hypothetical change only. Preserve the domain's population cutoff."""
    if not isinstance(count, int) or not isinstance(added, int) or count < 0 or added < 0:
        raise ValueError('Counts must be non-negative integers')
    valid = finite(population) and population >= minimum
    before = count * 10000 / population if valid else None
    after = (count + added) * 10000 / population if valid else None
    return {'before': before, 'after': after, 'change': after - before if valid else None,
            'residents_per_pharmacy': population / (count + added) if valid and count + added else None}


def weighted_gini(rows):
    """Population-weighted Gini of eligible area rates; not individual inequality."""
    valid = [(float(r['rate']), float(r['population'])) for r in rows
             if finite(r.get('rate')) and r['rate'] >= 0 and finite(r.get('population')) and r['population'] > 0]
    total = sum(w for _, w in valid)
    weighted = sum(x*w for x,w in valid)
    if not total or not weighted:
        return None
    return sum(w*v*abs(x-y) for x,w in valid for y,v in valid)/(2*total*weighted)


def metadata(points):
    """Explicit recorded tags only; never infer weekend availability or access."""
    def recorded(row, key):
        value = row.get(key)
        return isinstance(value, str) and bool(value.strip())
    def weekend(row):
        hours = row.get('hours') or ''
        # A named day or 24/7 is evidence of a weekend-related tag, not proof of opening.
        return bool(re.search(r'(?<![A-Za-z])(?:Sa|Su)(?![A-Za-z])|(?<!\d)24/7(?!\d)', hours))
    n = len(points)
    hours = sum(recorded(p, 'hours') for p in points)
    wheelchair = sum(recorded(p, 'wheelchair') for p in points)
    names = sum(recorded(p, 'name') for p in points)
    return {'count': n, 'hours': hours, 'wheelchair_recorded': wheelchair,
            'wheelchair_yes': sum((p.get('wheelchair') or '').strip().lower() == 'yes' for p in points),
            'weekend_mentions': sum(weekend(p) for p in points), 'names': names,
            'completeness': (hours+wheelchair+names)/(3*n) if n else None}


def hex_index(x, y, radius):
    """Nearest pointy-top hex centre in projected metres; cube rounding."""
    if not finite(radius) or radius <= 0 or not finite(x) or not finite(y):
        raise ValueError('Expected finite coordinates and positive radius')
    q = (math.sqrt(3)/3*x-y/3)/radius
    r = (2*y/3)/radius
    s = -q-r
    qi,ri,si = round(q),round(r),round(s)
    dq,dr,ds = abs(qi-q),abs(ri-r),abs(si-s)
    if dq > dr and dq > ds: qi = -ri-si
    elif dr > ds: ri = -qi-si
    return qi,ri


def hex_cells(points, radius):
    counts = {}
    for p in points:
        key = hex_index(p['x'], p['y'], radius)
        counts[key] = counts.get(key, 0) + 1
    return [{'x':radius*math.sqrt(3)*(q+r/2), 'y':radius*1.5*r, 'count':n}
            for (q,r),n in sorted(counts.items())]


def nearest_distance(x, y, points):
    """Straight-line distance in metric CRS; no network or access inference."""
    return min((math.hypot(x-p['x'],y-p['y']) for p in points), default=None)
