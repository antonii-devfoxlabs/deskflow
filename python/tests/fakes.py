"""The part that only a test hands in: a clock it can move on."""


class FakeClock:
    """Stands still until the test moves it."""

    def __init__(self) -> None:
        # In seconds since 1970, like the real time.
        self.now = 1_800_000_000

    def read(self) -> int:
        """Answer with the time, as the real clock does."""
        return self.now

    def forward(self, hours: int) -> None:
        """Move the time on."""
        self.now += hours * 3_600
