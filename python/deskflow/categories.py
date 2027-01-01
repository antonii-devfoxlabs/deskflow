"""The categories of every team."""

from deskflow.tree import Category, Codes, Group, Retired, Single

UPLOAD = Group("upload", (Single("photo"), Single("video")))
CRASH = Group("crash", (Single("startup"), UPLOAD))

TEAMS: dict[str, tuple[Category, ...]] = {
    "Billing": (
        Group("payments", (Single("refund"), Retired("receipt"))),
        Group("plans", (Single("upgrade"), Single("cancel"))),
    ),
    "Technical": (
        Group("account", (Single("login"), Single("password"))),
        Group("app", (CRASH, Single("slow"), Codes("E", 9))),
    ),
}
