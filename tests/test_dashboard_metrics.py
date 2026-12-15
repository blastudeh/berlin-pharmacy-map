"""Regression tests for the optional visual presentation helpers."""

import unittest
import pandas as pd
from osm_berlin.visualization.dashboard_metrics import column_heights, ranking, summarize, tag_present


class DashboardMetricsTests(unittest.TestCase):
    def test_blank_tags_are_not_recorded(self):
        self.assertEqual(tag_present(pd.Series(['Mo-Fr', '', '  ', None])).tolist(),
                         [True, False, False, False])

    def test_kpis_use_selected_areas_and_recorded_tags(self):
        points = pd.DataFrame({'opening_hours': ['Mo-Fr', None, ' '],
                               'wheelchair': ['yes', 'limited', None]})
        areas = pd.DataFrame({'count': [3, 0]})
        self.assertEqual(summarize(points, areas), {'mapped': 3, 'areas': 2,
            'zero_areas': 1, 'hours_recorded': 1, 'wheelchair_yes': 1})

    def test_ranking_ties_zero_and_missing(self):
        areas = pd.DataFrame({'PLZ': ['D', 'B', 'C', 'A'], 'value': [None, 4, 0, 4]})
        self.assertEqual(ranking(areas, 'PLZ')['PLZ'].tolist(), ['A', 'B', 'C', 'D'])

    def test_linear_column_heights(self):
        actual = column_heights(pd.Series([0, 2, 4, None]), max_height=100)
        self.assertEqual(actual.iloc[:3].tolist(), [0, 50, 100])
        self.assertTrue(pd.isna(actual.iloc[3]))

    def test_column_heights_without_positive_values(self):
        actual = column_heights(pd.Series([0, None, -1]))
        self.assertEqual(actual.iloc[0], 0)
        self.assertTrue(pd.isna(actual.iloc[1]))
        self.assertTrue(pd.isna(actual.iloc[2]))
