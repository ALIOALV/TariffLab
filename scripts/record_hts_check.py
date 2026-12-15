"""Record sync health independently of the versioned base-HTS snapshots."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

FEED = Path(__file__).resolve().parents[1] / 'data/hts-revisions'


def record(feed, outcome, now):
    path = feed / 'check-status.json'
    previous = json.loads(path.read_text()) if path.exists() else {}
    success = previous.get('lastSuccess')
    if outcome == 'success':
        manifest = json.loads((feed / 'manifest.json').read_text())
        revision = manifest['revisions'][-1]['id'] if manifest['revisions'] else manifest['base']
        success = {'at': now, 'revision': revision}
    status = {'schema': 1, 'lastAttempt': {'at': now, 'outcome': outcome}, 'lastSuccess': success}
    path.write_text(json.dumps(status, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('outcome', choices=['success', 'failure'])
    args = parser.parse_args()
    record(FEED, args.outcome, datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z'))
