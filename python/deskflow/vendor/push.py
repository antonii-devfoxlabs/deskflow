"""The push provider's SDK, version 2. No alert leaves: see the list."""

# What a phone can play. The loud one rings, even at night.
SOUNDS = ["none", "critical"]

# Every alert the provider was handed, by any Push, oldest first.
alerts: list[dict[str, str]] = []


class Dropped(Exception):
    """The provider does not deliver this alert."""


class Push:
    def __init__(self, account: str) -> None:
        self.account = account

    def alert(self, device: str, title: str, text: str, sound: str) -> None:
        if not device.startswith("phone-"):
            raise Dropped(f"{device} is not a device")
        if sound not in SOUNDS:
            raise Dropped(f"{sound} is not a sound")
        alerts.append(
            {"device": device, "title": title, "text": text, "sound": sound}
        )
