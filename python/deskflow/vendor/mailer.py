"""The mail provider's SDK. No email leaves: see the outbox."""

# Every email the provider was handed, by any Mailer, oldest first.
outbox: list[dict[str, str]] = []


class Mailer:
    def __init__(self, account: str) -> None:
        self.account = account

    def send(self, sender: str, to: str, subject: str, body: str) -> None:
        outbox.append(
            {"from": sender, "to": to, "subject": subject, "body": body}
        )
