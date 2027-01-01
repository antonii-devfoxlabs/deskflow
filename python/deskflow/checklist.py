"""The steps that an agent follows for one ticket."""

from collections.abc import Iterable, Iterator


class Checklist:
    """The steps, in order. No step is on the list twice."""

    def __init__(self, steps: Iterable[str]) -> None:
        self._steps: list[str] = []
        for step in steps:
            self.add(step)

    def add(self, step: str) -> None:
        """Put a step at the end, if it is not on the list yet."""
        if step not in self._steps:
            self._steps.append(step)

    def __iter__(self) -> Iterator[str]:
        return iter(self._steps)

    def clone(self) -> Checklist:
        """The same steps, in a checklist of its own."""
        return Checklist(self._steps)
