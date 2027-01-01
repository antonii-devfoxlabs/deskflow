"""The parts that a test hands in, in place of the real ones."""

from deskflow.desk import NotSent
from deskflow.emails import Message


class FakeMail:
    """Keeps every email it gets. Nothing leaves the test."""

    def __init__(self) -> None:
        # Every email that was not refused, oldest first.
        self.sent: list[Message] = []
        self._refused: set[str] = set()

    def refuse(self, address: str) -> None:
        """From now on, refuse every email to this address."""
        self._refused.add(address)

    def send(self, message: Message) -> None:
        """Keep one email, or refuse it as the real send does."""
        if message.to in self._refused:
            raise NotSent(f"{message.to} was refused")
        self.sent.append(message)
