import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("trade",Path(__file__).resolve().parents[1]/"scripts/refresh_trade_intelligence.py")
t=importlib.util.module_from_spec(spec)
spec.loader.exec_module(t)

class TradeTest(unittest.TestCase):
    def row(self,title,slug="trade-representative-office-of-united-states"):
        d=str(t.TODAY)
        return {"title":title,"document_number":"2026-26454","publication_date":d,
                "effective_on":d,"pdf_url":f"https://www.govinfo.gov/content/pkg/FR-{d}/pdf/2026-26454.pdf",
                "agencies":[{"slug":slug,"name":"Test Office"}]}
    def test_proposal_and_final_separated(self):
        self.assertEqual(t.doc_card(self.row("Notice of Request for Public Comments on Section 232 Investigation of Imports of Batteries"))["group"],"watch")
        self.assertIsNone(t.doc_card(self.row("Notice of Request for Public Comments on Section 232 Investigation of Imports of Batteries"))["effective"])
        self.assertEqual(t.doc_card(self.row("Technical Corrections to the Harmonized Tariff Schedule of the United States"))["group"],"official")
        self.assertIsNone(t.doc_card(self.row("Electricity Tariff Notice","federal-energy-regulatory-commission")))
    def test_no_untrusted_links(self):
        self.assertFalse(t.safe_url("https://www.govinfo.gov.evil.example/document.pdf"))
        self.assertFalse(t.safe_url("https://www.govinfo.gov@evil.example/header"))
        self.assertFalse(t.safe_url("http://www.govinfo.gov/document.pdf"))
        row=self.row("Technical Corrections to the Harmonized Tariff Schedule")
        row["pdf_url"]="https://www.govinfo.gov/wrong.pdf"
        self.assertIsNone(t.doc_card(row))
    def test_failed_feed_retains_previous_not_fresh(self):
        old=t.doc_card(self.row("Technical Corrections to the Harmonized Tariff Schedule"))
        old["verifiedAt"]="2026-12-29T01:00:00Z"
        before={"items":[old],"sources":{"federal-register":{"lastSuccess":old["verifiedAt"]}}}
        with patch.object(t,"usitc",return_value=([],0)), patch.object(t,"federal_register",side_effect=RuntimeError("offline")), patch.object(t,"ustr_policy",return_value=([],0)), patch.object(t,"curated",return_value=([],0)):
            result=t.refresh(before)
        self.assertEqual(result["sources"]["federal-register"]["state"],"failed")
        self.assertEqual(result["items"][0]["verifiedAt"],old["verifiedAt"])
        self.assertEqual(result["sources"]["federal-register"]["lastSuccess"],old["verifiedAt"])

if __name__=="__main__":unittest.main()
