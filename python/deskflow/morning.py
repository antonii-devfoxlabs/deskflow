"""Every morning: one email to each agent, with their open tickets."""

from contextlib import closing

from deskflow import desk, emails, rules, storage


def remind(send: desk.Send) -> None:
    """Send each agent the list of their open tickets."""
    for agent, address in desk.AGENTS.items():
        tickets = [desk.find(number) for number in _open_tickets(agent)]
        if tickets:
            listed = [(ticket, rules.status(ticket)) for ticket in tickets]
            send(emails.reminded(listed, to=address))


def _open_tickets(agent: str) -> list[int]:
    """The numbers of an agent's open tickets, the most urgent first."""
    with closing(storage.connect()) as database:
        tickets = database.execute(
            "SELECT id FROM tickets WHERE assignee = ? AND closed = 0"
            " ORDER BY due",
            (agent,),
        ).fetchall()
    return [ticket["id"] for ticket in tickets]
