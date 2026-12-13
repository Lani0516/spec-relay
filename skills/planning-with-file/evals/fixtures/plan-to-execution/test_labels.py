import unittest
from labels import normalize

class LabelsTest(unittest.TestCase):
    def test_order(self):
        self.assertEqual(normalize([" B ", "a", "B", " C"]), ["b", "a", "c"])
    def test_empty(self):
        self.assertEqual(normalize([" ", "", "\t"]), [])
    def test_unicode(self):
        self.assertEqual(normalize([" 數學 ", "數學", "Math"]), ["數學", "math"])
    def test_no_mutation(self):
        values = [" X "]
        normalize(values)
        self.assertEqual(values, [" X "])

if __name__ == "__main__":
    unittest.main()
