import base64
import hashlib
import hmac
import json
import unittest

from makarios_core.passes import read_pass

SECRET, SITE, NOW = "s3cret", "golden.example", 1000.0


def make(secret=SECRET, **changes):
    data = {"site": SITE, "email": "owner@example.test", "exp": NOW + 60, "nonce": "abc", **changes}
    encode = lambda raw: base64.urlsafe_b64encode(raw).decode().rstrip("=")
    body = encode(json.dumps(data).encode())
    return f"{body}.{encode(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())}"


class TestPasses(unittest.TestCase):
    def test_a_good_pass_is_read(self):
        self.assertEqual(read_pass(make(), SECRET, SITE, NOW)["email"], "owner@example.test")

    def test_bad_passes_are_refused(self):
        body, signature = make().split(".")
        other = make(email="someone@else.test").split(".")[0]
        for name, token in {
            "wrong key": make(secret="another"),
            "another site": make(site="other.example"),
            "expired": make(exp=NOW - 1),
            "too long lived": make(exp=NOW + 3600),
            "no nonce": make(nonce=""),
            "swapped body": f"{other}.{signature}",
            "garbage": "not-a-pass",
            "empty": "",
        }.items():
            with self.subTest(name):
                self.assertIsNone(read_pass(token, SECRET, SITE, NOW))

    def test_a_site_without_a_key_accepts_nothing(self):
        self.assertIsNone(read_pass(make(), None, SITE, NOW))
