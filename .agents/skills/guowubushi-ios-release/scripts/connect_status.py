"""Read the Fasting Until Morning app or a specific iOS build from App Store Connect."""

import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec, utils

APP_ID = "6762360504"
BUNDLE_ID = "com.guowu.fasting"
API = "https://api.appstoreconnect.apple.com/v1"


def encode(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=")


def token_from_config(config_file):
    config = json.loads(config_file.read_text())
    key_path = config_file.parent / Path(config["key_path"]).expanduser()
    key = serialization.load_pem_private_key(key_path.read_bytes(), password=None)
    if not isinstance(key, ec.EllipticCurvePrivateKey) or key.curve.name != "secp256r1":
        raise ValueError("Expected a P-256 App Store Connect team API key")
    now = int(time.time())
    header = {"alg": "ES256", "kid": config["key_id"], "typ": "JWT"}
    payload = {"iss": config["issuer_id"], "iat": now, "exp": now + 300, "aud": "appstoreconnect-v1"}
    body = b".".join(encode(json.dumps(item).encode()) for item in (header, payload))
    r, s = utils.decode_dss_signature(key.sign(body, ec.ECDSA(hashes.SHA256())))
    signature = r.to_bytes(32, "big") + s.to_bytes(32, "big")
    return (body + b"." + encode(signature)).decode("ascii")


def fetch(token, resource, params=None):
    url = API + resource
    if params:
        url += "?" + urlencode(params)
    request = Request(url, headers={"Authorization": "Bearer " + token})
    with urlopen(request, timeout=30) as response:
        return json.load(response)["data"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", help="iOS marketing version")
    parser.add_argument("--build", help="CFBundleVersion within that version")
    args = parser.parse_args()
    if bool(args.version) != bool(args.build):
        parser.error("supply --version and --build together")
    config_file = os.environ.get("ASC_CREDENTIALS_FILE")
    if not config_file:
        parser.error("set ASC_CREDENTIALS_FILE to your local team API key configuration")
    token = token_from_config(Path(config_file).expanduser())
    app = fetch(token, "/apps/" + APP_ID, {"fields[apps]": "name,bundleId"})
    if app["id"] != APP_ID or app["attributes"]["bundleId"] != BUNDLE_ID:
        raise ValueError("App Store Connect returned an unexpected app")
    print(app["attributes"]["name"], APP_ID, BUNDLE_ID)
    if args.version is None:
        return 0
    versions = fetch(token, "/preReleaseVersions", {
        "filter[app]": APP_ID, "filter[platform]": "IOS", "filter[version]": args.version,
    })
    if versions:
        builds = fetch(token, "/builds", {
            "filter[preReleaseVersion]": versions[0]["id"], "filter[version]": args.build,
        })
        if builds:
            print(args.version, args.build, builds[0]["attributes"]["processingState"])
            return 0
    print(args.version, args.build, "NOT_VISIBLE")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except HTTPError as error:
        print(f"Apple API returned HTTP {error.code} ({error.reason})", file=sys.stderr)
    except (OSError, URLError, ValueError, KeyError) as error:
        print(f"Status check failed: {error}", file=sys.stderr)
    sys.exit(1)
