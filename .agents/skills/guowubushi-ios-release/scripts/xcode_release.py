"""Archive, inspect, export or upload a GuowuBushiFasting iOS archive on macOS."""

import argparse
import json
import os
import plistlib
import subprocess
import sys
import tempfile
from pathlib import Path

APP_ID = "6762360504"
BUNDLE_ID = "com.guowu.fasting"


def read_plist(path):
    with path.open("rb") as stream:
        return plistlib.load(stream)


def project_config():
    root = Path.cwd()
    if not (root / "ios/app.xcworkspace").is_dir():
        root = root / "GuowuBushiFasting"
    if not (root / "ios/app.xcworkspace").is_dir():
        raise ValueError("Run from the project or its parent containing GuowuBushiFasting")
    expo = json.loads((root / "app.json").read_text())["expo"]
    submit = json.loads((root / "eas.json").read_text())["submit"]["production"]["ios"]
    if expo["ios"]["bundleIdentifier"] != BUNDLE_ID or str(submit["ascAppId"]) != APP_ID:
        raise ValueError("Bundle ID or App Store Connect app ID does not match GuowuBushiFasting")
    return root, expo, submit["appleTeamId"]


def inspect_archive(archive, team):
    props = read_plist(archive / "Info.plist")["ApplicationProperties"]
    app = archive / "Products" / props["ApplicationPath"]
    info = read_plist(app / "Info.plist")
    if props["Team"] != team or info["CFBundleIdentifier"] != BUNDLE_ID:
        raise ValueError("Archive bundle ID or signing team differs from the target")
    if "iPhoneOS" not in info.get("CFBundleSupportedPlatforms", []):
        raise ValueError("Archive does not contain an iOS device build")
    if not (app / "main.jsbundle").is_file():
        raise ValueError("React Native release bundle is missing")
    version, build = info["CFBundleShortVersionString"], info["CFBundleVersion"]
    print(f"{BUNDLE_ID} {version} ({build}) — {archive}", flush=True)
    return version, build


def signing_args(team, required=False):
    config_file = os.environ.get("ASC_CREDENTIALS_FILE")
    if not config_file and not required:
        return []
    if not config_file:
        raise ValueError("Set ASC_CREDENTIALS_FILE to the local team key configuration")
    source = Path(config_file).expanduser().resolve()
    credential = json.loads(source.read_text())
    if credential.get("team_id", team) != team:
        raise ValueError("Credential belongs to a different team")
    key_file = source.parent / Path(credential["key_path"]).expanduser()
    if not key_file.is_file():
        raise ValueError("Configured private key file is missing")
    return ["-allowProvisioningUpdates", "-authenticationKeyPath", str(key_file),
            "-authenticationKeyID", credential["key_id"], "-authenticationKeyIssuerID", credential["issuer_id"]]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    actions.add_parser("archive")
    for action in ("inspect", "export", "upload"):
        command = actions.add_parser(action)
        command.add_argument("archive", type=Path)
        if action == "upload":
            command.add_argument("--version", required=True)
            command.add_argument("--build", required=True)
    args = parser.parse_args()
    root, expo, team = project_config()
    output = root / "build/release-ios"
    if args.action == "inspect":
        inspect_archive(args.archive.resolve(), team)
        return
    if args.action == "archive":
        auth = signing_args(team)
        output.mkdir(parents=True, exist_ok=True)
        run = Path(tempfile.mkdtemp(prefix="archive-", dir=output))
        archive = run / "app.xcarchive"
        subprocess.run(["xcodebuild", "-workspace", "ios/app.xcworkspace", "-scheme", "app",
                        "-configuration", "Release", "-destination", "generic/platform=iOS",
                        "-archivePath", str(archive), *auth, "archive"], cwd=root, check=True)
        if inspect_archive(archive, team) != (expo["version"], str(expo["ios"]["buildNumber"])):
            raise ValueError("Archived version/build differs from app.json; check the Xcode target")
        return
    archive = args.archive.resolve()
    version, build = inspect_archive(archive, team)
    upload = args.action == "upload"
    if upload and (version, build) != (args.version, args.build):
        raise ValueError("Archive version/build differs from the requested upload")
    auth = signing_args(team, required=upload)
    if upload:
        check = subprocess.run([sys.executable, str(Path(__file__).with_name("connect_status.py")),
                                "--version", version, "--build", build], text=True, stdout=subprocess.PIPE)
        print(check.stdout, end="", flush=True)
        if check.returncode:
            raise ValueError("Could not verify the target build in App Store Connect")
        if check.stdout.splitlines()[-1] != f"{version} {build} NOT_VISIBLE":
            print("Apple already lists this build; skipping upload.")
            return
    output.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix=args.action + "-", dir=output))
    options = {"method": "app-store-connect", "destination": args.action,
               "signingStyle": "automatic", "teamID": team, "manageAppVersionAndBuildNumber": False,
               "uploadSymbols": True}
    options_path = run / "ExportOptions.plist"
    with options_path.open("wb") as stream:
        plistlib.dump(options, stream)
    target = run / "output"
    subprocess.run(["xcodebuild", "-exportArchive", "-archivePath", str(archive), "-exportPath",
                    str(target), "-exportOptionsPlist", str(options_path), *auth], cwd=root, check=True)
    if not upload:
        packages = list(target.glob("*.ipa"))
        if len(packages) != 1:
            raise ValueError(f"Expected one exported IPA under {target}")
        print(packages[0])


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        sys.exit(f"xcodebuild exited with code {error.returncode}; see its diagnostics above")
    except (OSError, ValueError, KeyError, plistlib.InvalidFileException) as error:
        sys.exit(str(error))
