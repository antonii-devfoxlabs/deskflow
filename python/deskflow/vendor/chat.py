"""The chat provider's SDK. No post leaves: see the list posts."""

# Every post the provider was handed, by any Chat, oldest first.
posts: list[dict[str, str]] = []


class Unknown(Exception):
    """Nobody in the chat has this name."""


class Chat:
    def __init__(self, account: str) -> None:
        self.account = account

    def post(self, name: str, text: str) -> None:
        if not name.startswith("@"):
            raise Unknown(f"{name} is not a name in the chat")
        posts.append({"name": name, "text": text})
