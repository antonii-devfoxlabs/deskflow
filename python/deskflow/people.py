"""Who is at the desk, and whom each person asks next."""

from dataclasses import dataclass

from deskflow.errors import DeskError


@dataclass(frozen=True)
class Person:
    """Somebody at the desk."""

    name: str
    email: str
    # Gives back up to this many euros, and asks nobody.
    euros: int
    # The person to ask next. The last one has nobody.
    above: Person | None = None

    def decides(self, euros: int) -> Person:
        """The first person, from here upward, who may say yes."""
        if euros <= self.euros:
            return self
        if self.above is None:
            raise DeskError("nobody at the desk may decide this")
        return self.above.decides(euros)


THEO = Person("Theo", "theo@example.com", euros=5_000)
FRIDA = Person("Frida", "frida@example.com", euros=500, above=THEO)
GRACE = Person("Grace", "grace@example.com", euros=50, above=FRIDA)
OMAR = Person("Omar", "omar@example.com", euros=50, above=FRIDA)
MIA = Person("Mia", "mia@example.com", euros=50, above=FRIDA)

PEOPLE = {each.name: each for each in [GRACE, OMAR, MIA, FRIDA, THEO]}
