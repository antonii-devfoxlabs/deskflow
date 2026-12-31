"""One ticket through the whole desk: `python -m deskflow`."""

from deskflow import desk, morning, rules, screens, storage
from deskflow.delivery import deliver
from deskflow.vendor.mailer import outbox


def main() -> None:
    storage.reset()
    ticket = desk.submit(
        "ada@example.com", "Refund for order 1042", "refund", "high", deliver
    )
    desk.submit(
        "ben@example.com", "The app is slow", "slow", "normal", deliver
    )
    print(screens.page(ticket))

    desk.assign(ticket, "Grace", deliver)
    print(f"Grace takes it: {rules.status(desk.find(ticket))}")
    morning.remind(deliver)
    desk.reply(ticket, "Your money is on its way.", deliver)
    print(f"Grace answers: {rules.status(desk.find(ticket))}")
    desk.close(ticket, deliver)
    print(f"Grace closes it: {rules.status(desk.find(ticket))}")

    print(screens.report())
    print(screens.poster())
    print(f"Emails sent: {len(outbox)}")


if __name__ == "__main__":
    main()
