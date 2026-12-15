import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import record_hts_check
import sync_usitc


class FeedStatusTest(unittest.TestCase):
    def test_status_preserves_last_success_on_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            feed = Path(tmp)
            manifest = feed / 'manifest.json'
            manifest.write_text(json.dumps({'revisions': [{'id': '2026-r24'}]}))
            record_hts_check.record(feed, 'success', '2026-12-15T10:00:00Z')
            record_hts_check.record(feed, 'failure', '2026-12-16T10:00:00Z')
            status = json.loads((feed / 'check-status.json').read_text())
            self.assertEqual(status['lastSuccess'], {'at': '2026-12-15T10:00:00Z', 'revision': '2026-r24'})
            self.assertEqual(status['lastAttempt']['outcome'], 'failure')
            self.assertEqual(json.loads(manifest.read_text())['revisions'][0]['id'], '2026-r24')

    def test_discovery_failure_can_confirm_but_not_import(self):
        with patch.object(sync_usitc, 'download', side_effect=URLError('blocked')), \
             patch.object(sync_usitc, 'current_name', return_value='2026HTSRev24') as current:
            sync_usitc.run()
            current.return_value = '2026HTSRev25'
            with self.assertRaisesRegex(ValueError, 'cannot safely import'):
                sync_usitc.run()

    def test_no_confirmation_when_upstream_catalogs_disagree(self):
        release = {'id': '2026-r24', 'label': '2026 Revision 24'}
        with patch.object(sync_usitc, 'download'), patch.object(sync_usitc, 'discover_api', return_value=[release]), \
             patch.object(sync_usitc, 'current_name', return_value='2026HTSRev25'):
            with self.assertRaisesRegex(ValueError, 'differs'):
                sync_usitc.run()


if __name__ == '__main__':
    unittest.main()
