import unittest
from intelligence_2027_metrics import scenario, weighted_gini, metadata, hex_cells, hex_index, nearest_distance
from intelligence_2027_payload import render_html, assemble


class IntelligenceTests(unittest.TestCase):
    def test_scenario_reuses_rate_formula(self):
        self.assertEqual(scenario(5,50000,3), {'before':1.0,'after':1.6,'change':0.6000000000000001,'residents_per_pharmacy':6250.0})

    def test_scenario_cutoff_and_zero(self):
        self.assertIsNone(scenario(1,499,4)['after'])
        self.assertIsNone(scenario(0,1000,0)['residents_per_pharmacy'])
        self.assertEqual(scenario(0,1000,1)['after'],10)
        with self.assertRaises(ValueError): scenario(1,1000,-1)

    def test_gini_equal_and_unequal(self):
        self.assertEqual(weighted_gini([{'rate':2,'population':100},{'rate':2,'population':400}]),0)
        self.assertEqual(weighted_gini([{'rate':0,'population':100},{'rate':2,'population':100}]),.5)

    def test_gini_excludes_missing_not_zero(self):
        self.assertEqual(weighted_gini([{'rate':0,'population':100},{'rate':2,'population':100},{'rate':None,'population':10000}]),.5)
        self.assertIsNone(weighted_gini([{'rate':0,'population':100}]))

    def test_metadata_distinguishes_unknown(self):
        points=[{'name':'A','hours':'Sa off','wheelchair':'yes'},{'name':'','hours':'Mo-Fr 10:00-17:00','wheelchair':'limited'}, {'hours':'24/7'}]
        m=metadata(points)
        self.assertEqual(m['weekend_mentions'],2)
        self.assertEqual(m['wheelchair_yes'],1)
        self.assertEqual(m['wheelchair_recorded'],2)
        self.assertAlmostEqual(m['completeness'],6/9)
        self.assertIsNone(metadata([])['completeness'])

    def test_hex_conserves_objects(self):
        points=[{'x':0,'y':0},{'x':1,'y':1},{'x':3000,'y':3000}]
        self.assertEqual(hex_index(0,0,500),(0,0))
        self.assertEqual(sum(r['count'] for r in hex_cells(points,500)),3)
        self.assertEqual(len(hex_cells(points,500)),2)
        with self.assertRaises(ValueError): hex_index(0,0,0)

    def test_nearest_distance(self):
        self.assertEqual(nearest_distance(0,0,[{'x':3,'y':4},{'x':6,'y':8}]),5)
        self.assertIsNone(nearest_distance(0,0,[]))

    def test_html_safe_embedded_data(self):
        html=render_html({'tag':'</script><script>alert(1)</script>'})
        self.assertIn('\\u003c/script\\u003e',html)
        self.assertNotIn('__BERLIN_DATA__',html)
        self.assertNotIn('</script><script>alert(1)',html)

    def test_empty_assembly(self):
        data=assemble([],[],[],'snapshot',0)
        self.assertEqual(data['source_count'],0)
        self.assertEqual(data['hexes']['500'],[])
        self.assertIsNone(data['gini'])

    def test_repository_snapshot_adapter(self):
        # CI with the original project dependencies and bundled snapshot.
        try: import geopandas
        except ImportError: self.skipTest('Original geospatial dependencies not installed')
        from intelligence_2027_payload import build_payload
        data=build_payload()
        self.assertEqual(data['source_count'],673)
        self.assertEqual(len(data['districts']),12)
        self.assertEqual(len(data['postal']),190)
        self.assertEqual(sum(r['count'] for r in data['districts']),673)
        self.assertEqual(sum(r['count'] for r in data['postal']),673)
        self.assertEqual(sum(c['count'] for c in data['hexes']['1000']),len(data['points']))
        self.assertGreater(len(render_html(data)),10000)
