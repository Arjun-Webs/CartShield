from fastapi import FastAPI, HTTPException
import json
import re
import httpx
from .assistant import choose_facts, local_chat
from .schemas import Conversation, Question, Signal

app = FastAPI(title="CartShield AI", docs_url=None, redoc_url=None)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/ask")
async def ask(question: Question):
    try:
        return {"keys": await choose_facts(question), "provider": "ollama"}
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        raise HTTPException(429 if status == 429 else 502, f"Provider returned HTTP {status}") from None
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
        raise HTTPException(503, "Ollama unavailable") from None


@app.post("/explain")
async def explain(signal: Signal):
    try:
        checks = {
            "Low-stock claim": ["Check stock for your selected size or variant.", "Compare other sellers before rushing to buy."],
            "Time pressure": ["Check when the offer ends for your selected item.", "Compare the final price before the deadline."],
            "Activity claim": ["Check whether the activity count applies to this item.", "Compare the price and features with your own needs."],
            "Renewal terms": ["Check the billing interval and renewal price.", "Check the cancellation deadline before subscribing."],
            "Fee disclosure": ["Check whether the displayed total includes this fee.", "Compare the itemised fee with the final payment summary."],
            "Loaded refusal": ["Look for a way to decline the offer.", "Check what changes when you decline."],
            "Selected extra": ["Check whether you selected this extra.", "Review the total with the optional extra removed."],
        }[signal.signal]
        answer = await local_chat(
            "Choose the most relevant shopping check for the quote.",
            signal.model_dump_json(), output_format={"type": "object", "required": ["check"],
                "properties": {"check": {"type": "string", "enum": checks}}}, tokens=48)
        check = json.loads(answer)["check"]
        if check not in checks:
            raise ValueError("Unknown shopping check")
        return {"explanation": check}
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
        raise HTTPException(503, "Ollama unavailable") from None


@app.post("/chat")
async def chat(conversation: Conversation):
    instruction = (
        "Answer in one or two short sentences. Avoid repetition. Use the conversation to interpret follow-ups. "
        "For other questions, answer normally. Say when information is missing.\n"
    )
    if conversation.page_facts:
        instruction += ("CartShield scores shopping practices. A score of 100 means zero deductions. "
                        "Use only these observations for claims about this page.\n" + conversation.page_facts)
    try:
        history = [turn.model_dump() for turn in conversation.history]
        if conversation.choices:
            schema = {"type": "object", "required": ["answer"], "properties": {
                "answer": {"type": "string", "enum": conversation.choices}}}
            result = await local_chat(instruction + "\nChoose the best verified answer.",
                                      conversation.question, history=history, output_format=schema, tokens=256)
            answer = json.loads(result)["answer"]
            if answer not in conversation.choices:
                raise ValueError("Invalid answer")
            return {"answer": answer}
        answer = await local_chat(instruction, conversation.question, tokens=160, history=history)
        # Keep complete sentences and stop at the first repeated claim.
        sentences = []
        for sentence in re.split(r"(?<=[.!?])\s+", answer):
            if sentence in sentences or len(sentences) == 2:
                break
            if sentence.endswith((".", "!", "?")):
                sentences.append(sentence)
        return {"answer": " ".join(sentences) or answer}
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
        raise HTTPException(503, "Ollama unavailable") from None
