import os
import unittest
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from backend.main import app

class AssistantTest(unittest.TestCase):
    client = TestClient(app)
    payload = {"intent":"price","allowed":["price","fees"],"context":{
        "site":"Flipkart","stage":"Cart","matched":True,"quantity":1,
        "original":99900,"current":99900,"payable":104800,"delta":4900,
        "savings":0,"score":100,"fees":[{"label":"Delivery","amount":4900}],
        "categories":[],"stages":["Product","Cart"]}}

    def test_reject_personal_fields(self):
        bad = {**self.payload,"context":{**self.payload["context"],"address":"test"}}
        self.assertEqual(self.client.post("/ask",json=bad).status_code,422)

    def test_ollama_topics(self):
        with patch.dict(os.environ, {"CARTSHIELD_PROVIDER":"cloud","GROQ_API_KEY":"test-only"}), patch(
            "backend.assistant.local_chat", new=AsyncMock(return_value='{"keys":["fees"]}')
        ):
            response = self.client.post("/ask", json=self.payload)
            self.assertEqual(response.json(), {"keys":["price","fees"],"provider":"ollama"})

    def test_local_explanation(self):
        with patch("backend.main.local_chat", new=AsyncMock(return_value='{"check":"Check stock for your selected size or variant."}')):
            response = self.client.post("/explain", json={"signal":"Low-stock claim","quote":"Only 2 left"})
            self.assertEqual(response.json(), {"explanation":"Check stock for your selected size or variant."})

    def test_ollama_timeout_uses_offline_path(self):
        import httpx
        with patch.dict(os.environ, {"CARTSHIELD_PROVIDER":"ollama"}), patch(
            "httpx.AsyncClient.post", new=AsyncMock(side_effect=httpx.ReadTimeout("timeout"))
        ) as post:
            self.assertEqual(self.client.post("/ask", json=self.payload).status_code, 503)
            post.assert_awaited_once()
            self.assertEqual(post.await_args.args[0], "http://127.0.0.1:11434/api/chat")

    def test_ollama_rejects_unverified_topic(self):
        with patch.dict(os.environ, {"CARTSHIELD_PROVIDER":"ollama"}), patch(
            "backend.assistant.local_chat", new=AsyncMock(return_value='{"keys":["invented"]}')
        ):
            self.assertEqual(self.client.post("/ask", json=self.payload).status_code, 503)
