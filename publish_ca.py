"""Publish the public GitRelic address via the authenticated local GitHub CLI."""
import argparse
import base64
import json
import subprocess
import http.client
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys

REPO = 'cianmanrun/CodeDNA'
BRANCH = 'ca-live'
ENDPOINT = f'repos/{REPO}/contents/address.json'
ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

def valid_address(value):
    if not 32 <= len(value) <= 44:
        return False
    number = 0
    for ch in value:
        if ch not in ALPHABET:
            return False
        number = 58 * number + ALPHABET.index(ch)
    return len(value) - len(value.lstrip('1')) + (number.bit_length() + 7)//8 == 32

def api(path, data=None):
    cmd = ['gh', 'api', path]
    if data is not None:
        cmd.extend(['--method','PUT','--input','-'])
    raw = subprocess.check_output(cmd, input=json.dumps(data).encode() if data is not None else None)
    return json.loads(raw)

# Only public information, held outside the checkout. GitHub checks the blob
# ID on every PUT, so two writers cannot silently overwrite one another.
CACHE = Path.home()/'.cache'/'gitrelic'/'address-state.json'

def read_current():
    entry = api(ENDPOINT + '?ref=' + BRANCH)
    return entry['sha'],json.loads(base64.b64decode(entry['content']))

def warm():
    conn=http.client.HTTPSConnection('ntfy.sh',timeout=5)
    conn.connect()
    return conn

def notify(channel):
    try:
        conn=channel.result()
        try:
            conn.request('POST','/gitrelic-release-d74a21ba834c4b3a948f5e8a6c1dcf43',
                         body=b'invalidate-v1',headers={'Content-Type':'text/plain','Cache':'no','Firebase':'no'})
            response=conn.getresponse()
            if response.status!=200 or json.load(response).get('event')!='message':
                raise ValueError('Missing acknowledgment')
        finally:
            conn.close()
    except (OSError,ValueError,http.client.HTTPException) as error:
        print(f'Notification failed ({error}). The periodic check will retry.',file=sys.stderr)

def remember(sha,record):
    try:
        CACHE.parent.mkdir(exist_ok=True,parents=True)
        CACHE.write_text(json.dumps([sha,record]),encoding='utf8')
    except OSError:
        print('Local state cache unavailable', file=sys.stderr)

def publish(ca=None, probe=False):
    if ca not in (None,'') and not valid_address(ca):
        raise ValueError('Expected a base58 Solana address encoding exactly 32 bytes')
    if ca is None and not probe:
        sha,before=read_current()
        remember(sha,before)
        return before
    try:
        sha,before=json.loads(CACHE.read_text(encoding='utf8'))
    except (ValueError,OSError):
        sha,before=read_current()
    if ca==before['ca'] and not probe:
        sha,before=read_current()
        remember(sha,before)
    if before.get('project') != 'GitRelic' or type(before.get('revision')) is not int:
        raise ValueError('Unexpected address register')
    if ca is None:
        ca = before['ca']
    if not probe and ca == before['ca']:
        return before
    updated = {'project':'GitRelic','revision':before['revision']+1,'ca':ca}
    content = json.dumps(updated, separators=(',',':'))+'\n'
    with ThreadPoolExecutor(1) as pool:
        channel=pool.submit(warm)
        try:
            result = api(ENDPOINT, {
                'branch': BRANCH,
                'sha': sha,
                'message': 'Check CA propagation without changing address' if probe else ('Update GitRelic public CA' if ca else 'Reset GitRelic CA to TBA'),
                'content': base64.b64encode(content.encode()).decode()
            })
        except subprocess.CalledProcessError:
            # Never retry over an unexpected concurrent change.
            CACHE.unlink(missing_ok=True)
            raise
        print(result['commit']['html_url'],flush=True)
        remember(result['content']['sha'],updated)
        notify(channel)
    return updated

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--set',dest='address')
    mode.add_argument('--clear',action='store_true')
    mode.add_argument('--probe',action='store_true',help='Increment revision, keeping the current CA')
    mode.add_argument('--status',action='store_true')
    args = parser.parse_args()
    if args.address is not None and not valid_address(args.address):
        parser.error('Expected a base58 address encoding exactly 32 bytes. To clear use --clear.')
    print(json.dumps(publish('' if args.clear else args.address,args.probe)))
