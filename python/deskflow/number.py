"""The number of a ticket, and what the desk can do with one."""


class TicketId:
    """The number of one ticket, checked when it is made."""

    def __init__(self, number: int) -> None:
        if number < 1:
            raise ValueError(f"{number} is not the number of a ticket")
        self.number = number
