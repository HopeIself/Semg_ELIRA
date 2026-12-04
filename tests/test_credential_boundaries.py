"""Offline credential and identity regression tests using Flask's normal routes."""
import contextlib
import io
import logging
import os
from pathlib import Path
import secrets
import sys
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

import jwt
import pandas as pd
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from werkzeug.security import check_password_hash

BACKEND = Path(__file__).resolve().parents[1] / "houduan"
sys.path.insert(0, str(BACKEND))
import app as backend


class CredentialBoundaries(unittest.TestCase):
    def setUp(self):
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        self.temp = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        self.accounts = self.temp / "accounts.xlsx"
        self.profiles = self.temp / "profiles.xlsx"
        self.stack.enter_context(patch.object(backend, "excel_file", str(self.accounts)))
        self.stack.enter_context(patch.object(backend, "USER_FILE", str(self.profiles)))
        self.stack.enter_context(patch.object(backend, "CURRENT_AI_SESSION", None))
        self.stack.enter_context(patch.dict(backend.app.config, {
            "TESTING": True, "JWT_SECRET_KEY": secrets.token_hex(32),
        }))
        self.stack.enter_context(patch.dict(os.environ, {
            settings["env_var"]: "" for settings in backend.AI_MODELS.values()
        }))
        for name in ("RTC_APP_ID", "RTC_APP_KEY", "client_id", "public_key_id", "private_key_path"):
            self.stack.enter_context(patch.object(backend, name, ""))
        self.exchange = self.stack.enter_context(
            patch.object(backend.requests, "post", side_effect=AssertionError("Unexpected provider call"))
        )
        self.fake_model = Mock()
        self.stack.enter_context(patch.dict(backend.AI_MODELS["DeepSeek"], {"session_class": self.fake_model}))
        self.password = secrets.token_urlsafe(24)
        self.user = "fixture-account-1"
        self.email = "regression@example.invalid"
        self.role = "patient"
        pd.DataFrame([{"id":self.user, "email":self.email, "password":self.password, "role":self.role}]).to_excel(self.accounts, index=False)
        pd.DataFrame([{"userId":self.user, "AI_name":"DeepSeek"}]).to_excel(self.profiles, index=False)
        self.client = backend.app.test_client()

    def login(self, **changes):
        values = {"email": self.email, "password": self.password, "role": self.role}
        return self.client.post("/api/user/login", json={**values, **changes})

    def headers(self):
        result = self.login()
        self.assertEqual(result.status_code, 200)
        return {"Authorization": "Bearer " + result.json["data"]["token"]}

    def test_legacy_account_migrates_on_valid_login_only(self):
        self.assertEqual(self.login(password="incorrect").status_code, 401)
        self.assertEqual(self.login(role="wrong-role").status_code, 403)
        self.assertEqual(pd.read_excel(self.accounts).at[0,"password"], self.password)
        headers = self.headers()
        self.assertEqual(self.client.get("/protected", headers=headers).json["logged_in_as"], self.user)
        self.assertTrue(check_password_hash(pd.read_excel(self.accounts).at[0,"password"], self.password))
        self.assertEqual(self.login().status_code, 200)

    def test_new_account_stores_only_password_hash(self):
        new_email = "another@example.invalid"
        values = {"email":new_email, "password":self.password, "role":self.role}
        self.assertEqual(self.client.post("/api/user/register", json=values).status_code, 200)
        stored = pd.read_excel(self.accounts).set_index("email").at[new_email, "password"]
        self.assertNotEqual(stored, self.password)
        self.assertTrue(check_password_hash(stored, self.password))
        self.assertEqual(self.login(email=new_email).status_code, 200)

    def test_login_credentials_and_bearers_are_absent_from_logs(self):
        output = io.StringIO()
        handler = logging.StreamHandler(output)
        logger = logging.getLogger()
        logger.addHandler(handler)
        self.addCleanup(logger.removeHandler, handler)
        wrong_email = "absent@example.invalid"
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            self.assertEqual(self.login(email=wrong_email).status_code, 401)
            self.assertEqual(self.login(role="wrong-role").status_code, 403)
            token = self.login().json["data"]["token"]
        for value in (self.email, wrong_email, self.password, token):
            self.assertNotIn(value, output.getvalue())

    def test_model_defaults_require_server_configuration_and_do_not_return_keys(self):
        headers = self.headers()
        select = lambda: self.client.post("/api/init-ai-session", json={"id":self.user}, headers=headers)
        self.assertEqual(select().status_code, 503)
        self.fake_model.assert_not_called()
        credential = secrets.token_urlsafe(36)
        with patch.dict(os.environ, {"DEEPSEEK_API_KEY":credential}):
            response = select()
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json, {"model_name":"DeepSeek"})
            self.fake_model.assert_called_once_with(api_key=credential)
            catalogue = self.client.get("/api/models")
            self.assertIn("DeepSeek", catalogue.json)
            self.assertNotIn(credential.encode(), catalogue.data)

    def test_coze_and_rtc_require_identity_and_reject_cross_user_requests(self):
        headers = self.headers()
        for route, field in [("/api/get_access_token","id"), ("/api/get_rtc_auth","userId")]:
            with self.subTest(route=route):
                values = {field:"other-account", "roomId":"example-room"}
                self.assertEqual(self.client.post(route,json=values).status_code, 401)
                self.assertEqual(self.client.post(route,json=values,headers=headers).status_code, 403)
                values[field] = self.user
                self.assertEqual(self.client.post(route,json=values,headers=headers).status_code, 503)
        self.exchange.assert_not_called()

    def test_refreshed_coze_tokens_use_new_signed_user_scoped_assertions(self):
        private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        key_file = self.temp / "fixture-key.pem"
        key_file.write_bytes(private_key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
        ))
        headers = self.headers()
        self.exchange.side_effect = None
        def reply(*args, **kwargs):
            return Mock(status_code=200, json=lambda: {"access_token":secrets.token_urlsafe(23), "expires_in":3600})
        self.exchange.side_effect = reply
        assertions, temporary_tokens = [], []
        with patch.multiple(backend,client_id="fixture-client",public_key_id="fixture-kid",private_key_path=str(key_file)):
            for _ in range(2):
                response = self.client.post("/api/get_access_token", json={"id":self.user}, headers=headers)
                self.assertEqual(response.status_code, 200)
                self.assertIn("no-store", response.headers.get("Cache-Control",""))
                temporary_tokens.append(response.json["access_token"])
                options = self.exchange.call_args.kwargs
                self.assertEqual(options["json"]["duration_seconds"], 3600)
                assertion = options["headers"]["Authorization"].removeprefix("Bearer ")
                claims = jwt.decode(assertion,private_key.public_key(),algorithms=["RS256"],
                                    audience=backend.api_base.removeprefix("https://"),issuer="fixture-client")
                self.assertEqual(jwt.get_unverified_header(assertion)["kid"], "fixture-kid")
                self.assertEqual(claims["session_name"], self.user)
                self.assertEqual(claims["exp"]-claims["iat"], 3600)
                assertions.append(claims["jti"])
        self.assertEqual(len(set(assertions)), 2)
        self.assertEqual(len(set(temporary_tokens)), 2)

    def test_rtc_refresh_returns_signed_room_scoped_token_without_root_secret(self):
        app_id = secrets.token_hex(12)
        app_key = secrets.token_urlsafe(32)
        headers = self.headers()
        tokens = []
        with patch.multiple(backend, RTC_APP_ID=app_id, RTC_APP_KEY=app_key):
            for _ in range(2):
                r = self.client.post("/api/get_rtc_auth",json={"userId":self.user,"roomId":"fixture-room"},headers=headers)
                self.assertEqual(r.status_code, 200)
                self.assertIn("no-store", r.headers.get("Cache-Control",""))
                self.assertNotIn(app_key.encode(), r.data)
                self.assertEqual(r.json["appId"], app_id)
                token = backend.AccessToken.parse(r.json["token"])
                self.assertTrue(token.verify(app_key))
                self.assertEqual((token.room_id,token.user_id), ("fixture-room",self.user))
                self.assertLessEqual(abs(token.expire_at-time.time()-3600), 5)
                tokens.append(r.json["token"])
        self.assertNotEqual(*tokens)
        self.exchange.assert_not_called()


if __name__ == "__main__":
    unittest.main()
