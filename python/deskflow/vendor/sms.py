"""The SMS provider's SDK. No SMS leaves: see the list texts."""

# The longest SMS that the provider takes, in characters.
LIMIT = 160

# Every SMS the provider was handed, by any Sms, oldest first.
texts: list[dict[str, str]] = []


class Rejected(Exception):
    """The provider does not take this SMS."""


class Sms:
    def __init__(self, account: str) -> None:
        self.account = account

    def text(self, number: str, words: str) -> None:
        if not number.startswith("+"):
            raise Rejected(f"{number} is not a phone number")
        if len(words) > LIMIT:
            raise Rejected(f"{len(words)} characters do not fit into one SMS")
        texts.append({"number": number, "words": words})
