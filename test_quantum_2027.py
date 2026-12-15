"""Independent tests for Quantum logic, without changing prior tests."""
import json
from pathlib import Path
import unittest
from quantum_2027_model import parse_hours,schedule_status,projection,closure_screen,align_network
from quantum_network_import import allowed

FORECAST=json.loads(Path(__file__).with_name('quantum_forecast.json').read_text())
class QuantumTests(unittest.TestCase):
    def test_regular_week(self):
        s=parse_hours('Mo-Th 08:00-19:00; Fr 08:00-18:30; Sa 09:00-13:00')
        self.assertEqual(schedule_status(s,0,480),'scheduled')
        self.assertEqual(schedule_status(s,0,1140),'out_of_hours')
        self.assertEqual(schedule_status(s,6,720),'out_of_hours')
    def test_split_hours_and_override(self):
        s=parse_hours('Mo-Fr 08:00-12:00, 13:00-19:00; We off')
        self.assertEqual(schedule_status(s,0,750),'out_of_hours')
        self.assertEqual(schedule_status(s,0,780),'scheduled')
        self.assertEqual(schedule_status(s,2,900),'out_of_hours')
    def test_missing_and_complex_unknown(self):
        for v in ('','PH off','Mo 18:00-02:00','Mo 26:00-27:00','unknown'):
            self.assertIsNone(parse_hours(v))
            self.assertEqual(schedule_status(parse_hours(v),0,720),'unknown')
    def test_full_week(self):
        self.assertEqual(schedule_status(parse_hours('24/7'),6,1439),'scheduled')
    def test_projection_published_benchmarks(self):
        self.assertEqual(projection(FORECAST,'',2024),3897000)
        self.assertEqual(projection(FORECAST,'Pankow',2040),455000)
        self.assertEqual(projection(FORECAST,'Pankow',2035),446500)
        with self.assertRaises(ValueError):projection(FORECAST,'',2041)
    def test_closure_and_addition_invariants(self):
        samples=[[0,0,'a',100,0,'D'],[1000,0,'b',200,0,'D'],[2000,0,'c',None,0,'D']]
        pts=[[0,0],[1000,0]]
        old=json.dumps(pts)
        a=closure_screen(samples,pts,closed=[1])
        self.assertEqual(a,{'known_population':300.,'before':300.,'after':100.})
        b=closure_screen(samples,pts,closed=[1],additions=[(1000,0)])
        self.assertEqual(b['before'],b['after'])
        self.assertEqual(json.dumps(pts),old)
    def test_district_and_unknown_population(self):
        samples=[[0,0,'a',100,0,'A'],[1000,0,'b',200,0,'B'],[2000,0,'c',None,0,'A']]
        self.assertEqual(closure_screen(samples,[(0,0)],district='A')['known_population'],100)
    def test_network_alignment_no_guessing(self):
        snapshot={'points':[{'x':1,'y':2}]}
        candidate={'point_keys':[[1,2]],'sample_keys':[[3,4,'a'],[5,6,'b']],
                   'profiles':{m:{'distances_m':[100,200]} for m in ('foot','bicycle')}}
        sample={'samples':[[5,6,'b'],[7,8,'c'],[3,4,'a']]}
        result=align_network(candidate,snapshot,sample)
        self.assertEqual(result['profiles']['foot']['distances_m'],[200,None,100])
        self.assertEqual(result['matched_samples'],2)
        self.assertIsNone(align_network(candidate,{'points':[{'x':9,'y':2}]},sample))
    def test_network_access_rules(self):
        self.assertFalse(allowed({'highway':'motorway'},'foot'))
        self.assertFalse(allowed({'highway':'residential','access':'private'},'bicycle'))
        self.assertTrue(allowed({'highway':'cycleway'},'bicycle'))
        self.assertFalse(allowed({'highway':'steps'},'bicycle'))
        self.assertTrue(allowed({'highway':'footway','bicycle':'designated'},'bicycle'))
if __name__=='__main__':unittest.main(verbosity=2)
