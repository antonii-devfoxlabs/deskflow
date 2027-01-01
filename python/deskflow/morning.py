"""Every morning: one email to each agent, with their open tickets."""

from deskflow import desk, emails, rules


def remind(tickets: desk.TicketRepository, send: desk.Send) -> list[str]:
    """Send each agent their open tickets; return the refused addresses."""
    refused = []
    active = tickets.active()
    for agent, address in desk.AGENTS.items():
        mine = [ticket for ticket in active if ticket["assignee"] == agent]
        if mine:
            listed = [(ticket, rules.status(ticket)) for ticket in mine]
            try:
                send(emails.reminded(listed, to=address))
            except desk.NotSent:
                refused.append(address)
    return refused
