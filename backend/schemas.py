from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

Topic = Literal["price", "fees", "savings", "pressure", "score", "review"]
Stage = Literal["Product", "Cart", "Checkout", "Order review", "Browsing"]

class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

class Fee(StrictModel):
    label: Literal["Delivery", "Platform", "Handling", "Packaging", "Protection", "Other fees", "Tax", "Service", "Protection plan", "Additional service"]
    amount: int = Field(ge=0)

class Context(StrictModel):
    site: Literal["Amazon", "Flipkart", "ShieldMart"]
    stage: Stage
    matched: bool
    quantity: int | None
    original: int | None
    current: int | None
    payable: int | None
    delta: int | None
    savings: int
    score: int | None = Field(ge=0, le=100)
    fees: list[Fee] = Field(max_length=40)
    categories: list[Literal["Urgency pressure", "Scarcity pressure", "Social pressure", "Confirmshaming", "Preselected add-on", "Selected add-on", "Late fee disclosure", "Unexplained increase"]] = Field(max_length=8)
    stages: list[Stage] = Field(max_length=12)

class Question(StrictModel):
    intent: Topic
    context: Context
    allowed: list[Topic] = Field(min_length=1, max_length=6)


class Signal(StrictModel):
    signal: Literal["Low-stock claim", "Time pressure", "Activity claim", "Renewal terms",
                    "Fee disclosure", "Loaded refusal", "Selected extra"]
    quote: str = Field(min_length=1, max_length=420)


class ChatTurn(StrictModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1200)


class Conversation(StrictModel):
    question: str = Field(min_length=1, max_length=300)
    history: list[ChatTurn] = Field(max_length=4)
    page_facts: str = Field(max_length=3000)
    choices: list[str] = Field(default_factory=list, max_length=2)
