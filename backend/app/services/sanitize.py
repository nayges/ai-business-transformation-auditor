"""Text sanitisation and prompt-injection screening for free-text business inputs."""
import re
import unicodedata

_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_TAGS = re.compile(r"<[^>]{0,200}>")

INJECTION_PATTERNS = [
    r"ignore (all |any )?(previous|prior|above) (instructions|prompts?)",
    r"disregard (the )?(system|previous) (prompt|instructions)",
    r"you are now",
    r"system prompt",
    r"reveal (your|the) (instructions|prompt|api key)",
    r"act as (an? )?(admin|developer|jailbreak)",
    r"</?(system|assistant|user)>",
    r"\bdo anything now\b",
    r"override (the )?(roi|calculation|financial)",
]
_INJ = re.compile("|".join(INJECTION_PATTERNS), re.IGNORECASE)


def clean_text(value: str | None, max_len: int = 1000) -> str:
    """Normalise unicode, drop control characters and HTML tags, collapse whitespace, truncate."""
    if not value:
        return ""
    v = unicodedata.normalize("NFKC", str(value))
    v = _CONTROL.sub("", v)
    v = _TAGS.sub("", v)
    v = re.sub(r"\s+", " ", v).strip()
    return v[:max_len]


def detect_injection(value: str) -> bool:
    return bool(_INJ.search(value or ""))


def neutralise_for_prompt(value: str, max_len: int = 500) -> str:
    """Prepare untrusted text for inclusion in an LLM prompt.

    Suspicious instruction-like phrases are redacted; the remainder is returned as plain data
    that the caller must place inside clearly delimited data blocks.
    """
    v = clean_text(value, max_len)
    v = _INJ.sub("[redacted-instruction]", v)
    return v.replace("```", "'''")
