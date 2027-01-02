"""Install the local marketplace in a disposable Codex profile and verify skill discovery."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from threading import Timer

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def discover(env):
    requests = [
        {"id": 1, "method": "initialize", "params": {
            "clientInfo": {"name": "nocms-test", "version": "1"}}},
        {"method": "initialized", "params": {}},
        {"id": 2, "method": "skills/list", "params": {
            "cwds": [str(ROOT)], "forceReload": True}},
    ]
    with subprocess.Popen(["codex", "app-server"], cwd=ROOT, env=env,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as server:
        timer = Timer(60, server.kill)
        timer.start()
        try:
            for request in requests:
                server.stdin.write(json.dumps(request) + "\n")
                server.stdin.flush()
                if "id" not in request:
                    continue
                for line in server.stdout:
                    reply = json.loads(line)
                    if reply.get("id") == request["id"]:
                        if "error" in reply:
                            raise RuntimeError(reply["error"])
                        break
                else:
                    raise RuntimeError("Codex stopped before replying")
            return reply["result"]["data"][0]
        finally:
            timer.cancel()
            server.terminate()


def test(home):
    env = dict(os.environ, CODEX_HOME=str(home))

    def run(*args):
        subprocess.run(args, cwd=ROOT, env=env, check=True, timeout=60)

    market = read(ROOT / ".agents/plugins/marketplace.json")
    run("codex", "plugin", "marketplace", "add", str(ROOT))
    expected = set()
    for entry in market["plugins"]:
        folder = ROOT / entry["source"]["path"]
        manifest = read(folder / ".codex-plugin/plugin.json")
        original = read(folder / ".claude-plugin/plugin.json")
        for key in ("name", "version"):
            if manifest[key] != original[key]:
                raise ValueError(f"{folder}: inconsistent {key}")
        name = entry["name"]
        run("codex", "plugin", "add", name + "@" + market["name"])
        for skill in (folder / "skills").glob("*/SKILL.md"):
            expected.add(name + ":" + skill.parent.name)

    result = discover(env)
    found = {s["name"]: Path(s["path"]) for s in result["skills"] if s["enabled"]}
    missing = expected - found.keys()
    if missing or result["errors"]:
        raise RuntimeError((missing, result["errors"]))
    print(f"{len(expected)} enabled NoCMS skills", flush=True)
    skill = found["nocms:check-page"]
    if not skill.resolve().is_relative_to(home.resolve()):
        raise RuntimeError(f"Expected installed skill in test profile, got {skill}")
    run("node", str(skill.parent / "scripts/check.mjs"), "example.com")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="nocms-codex-") as tmp:
        test(Path(tmp).resolve())
