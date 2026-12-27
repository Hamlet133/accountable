"""Q4: only this computer, and only the app's own pages."""

import http.client
import os
import socket
import subprocess
import sys
import time
from contextlib import closing

import pytest

from app import config


def test_answers_its_own_page(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    own = {"origin": "http://127.0.0.1:8000", "sec-fetch-site": "same-origin"}
    assert client.get("/api/health", headers=own).status_code == 200


@pytest.mark.parametrize("host", ["example.com", "accountable.example.com:8000", "192.168.1.20:8000", "127.0.0.1.example.com", ""])
def test_other_hosts_are_refused(client, host):
    answer = client.get("/api/health", headers={"host": host})
    assert answer.status_code == 403
    assert "this computer" in answer.json()["message"]


@pytest.mark.parametrize(
    "headers",
    [
        {"origin": "https://example.com"},
        {"origin": "null"},
        {"origin": "http://127.0.0.1:9999"},
        {"sec-fetch-site": "cross-site"},
        {"sec-fetch-site": "same-site"},
    ],
)
def test_other_websites_are_refused(client, headers):
    assert client.get("/api/health", headers=headers).status_code == 403


def free_port() -> int:
    with socket.socket() as probe:
        probe.bind((config.HOST, 0))
        return probe.getsockname()[1]


def test_listens_only_on_this_computer(database):
    port = free_port()
    env = {**os.environ, "ACCOUNTABLE_DB": str(database), "ACCOUNTABLE_PORT": str(port), "PYTHONPATH": str(config.PROJECT / "backend")}
    app = subprocess.Popen([sys.executable, "-m", "app.main"], env=env)
    try:
        for _ in range(100):
            try:
                # Not urllib: it prepares for secure connections too, which an antivirus setting can make crash.
                with closing(http.client.HTTPConnection(config.HOST, port, timeout=1)) as web:
                    web.request("GET", "/api/health")
                    assert web.getresponse().status == 200
                break
            except OSError:
                time.sleep(0.1)
        else:
            pytest.fail("The app didn't start")
        others = {info[4][0] for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)} - {"127.0.0.1"}
        if not others:
            pytest.skip("This computer has no other address to try")
        for address in others:
            with socket.socket() as probe:
                probe.settimeout(1)
                assert probe.connect_ex((address, port)) != 0, f"Reachable on {address}"
    finally:
        app.kill()
        app.wait()
