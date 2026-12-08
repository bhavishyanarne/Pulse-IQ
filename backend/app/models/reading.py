from typing import Literal
from pydantic import BaseModel, Field, ConfigDict

CognitiveLoad = Literal["Low", "Moderate", "High"]
ReadinessStatus = Literal["Optimal", "Balanced", "Strained"]

class CreateReading(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    hrvMs: float = Field(ge=10, le=250)
    restingHr: float = Field(ge=30, le=160)
    sleepHours: float = Field(ge=0.5, le=18)
    remPct: float = Field(ge=0, le=60)
    deepPct: float = Field(ge=0, le=60)
    strain: float = Field(ge=0, le=21)
    cognitiveLoad: CognitiveLoad
    notes: str = Field(default="", max_length=500)
