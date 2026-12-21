import json
import tempfile
import unittest
from pathlib import Path
from extshift.core import convert_extract_payload, estimate_extract_tco, scan_directory
from extshift.cli import handle_rpc


class TestExtShift(unittest.TestCase):
    def test_scan_and_convert(self):
        with tempfile.TemporaryDirectory() as td:
            Path(td, "crawl.py").write_text('url = "https://api.firecrawl.dev/v1/extract"\nres = firecrawl.extract(urls=["https://x.io"])\n')
            res = scan_directory(td)
            self.assertGreaterEqual(res["total_hits"], 2)
            conv = convert_extract_payload(json.dumps({"urls": ["https://x.io/page"], "schema": {"properties": {"headline": {}}}}))
            self.assertEqual(conv["recommended_tool"], "read")
            self.assertEqual(conv["extracted_fields"], ["headline"])

    def test_tco_and_mcp(self):
        tco = estimate_extract_tco(10000)
        self.assertLess(tco["everyinfra_payg_usd"], tco["firecrawl_monthly_tier_usd"])
        res = handle_rpc({"id": 9, "method": "tools/list"})
        self.assertEqual(len(res["result"]["tools"]), 3)


if __name__ == "__main__":
    unittest.main()
