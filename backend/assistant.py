import json
import os
import httpx
from .schemas import Question

async def local_chat(instruction, content, *, output_format=None, tokens=80, history=()):
    payload = {
        "model": os.getenv("OLLAMA_MODEL") or "smollm2:135m-instruct-q4_K_M",
        "messages": [{"role": "system", "content": instruction},
                     *history, {"role": "user", "content": content}],
        "stream": False,
        "keep_alive": "15m",
        "options": {"temperature": 0, "num_predict": tokens, "repeat_penalty": 1.15, "num_ctx": 2048},
    }
    if output_format:
        payload["format"] = output_format
    async with httpx.AsyncClient(timeout=15, trust_env=False) as client:
        response = await client.post("http://127.0.0.1:11434/api/chat", json=payload)
    response.raise_for_status()
    content = response.json()["message"]["content"]
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Empty Ollama answer")
    return content.strip()


async def choose_facts(question: Question) -> list[str]:
    schema = {"type": "object", "required": ["keys"], "properties": {
            "keys": {"type": "array", "minItems": 1, "maxItems": len(question.allowed),
                     "items": {"type": "string", "enum": question.allowed}}}}
    content = await local_chat(
            "Select relevant topics from allowed. Include the first topic.",
            question.model_dump_json(), output_format=schema, tokens=48)
    keys = json.loads(content)["keys"]
    if not isinstance(keys, list) or any(k not in question.allowed for k in keys):
        raise ValueError("Invalid topics")
    return list(dict.fromkeys([question.allowed[0], *keys]))
