"""The programs, started the way a person starts them."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

PROJECT = Path(__file__).parents[1]


def run(folder: Path, mode: str, program: str, *words: str) -> str:
    """Start a program in this folder, and give back what it prints."""
    settings = {
        "DESKFLOW_MODE": mode,
        "DESKFLOW_STOPPED": "",
        "PYTHONPATH": str(PROJECT),
    }
    done = subprocess.run(
        [sys.executable, "-m", program, *words],
        cwd=folder,
        env={**os.environ, **settings},
        stdout=subprocess.PIPE,
        text=True,
        check=True,
    )
    return done.stdout


def test_the_demo_runs_to_its_end_without_a_file(tmp_path: Path) -> None:
    printed = run(tmp_path, "test", "deskflow")
    assert printed.endswith("Sent: email 0, chat 0, SMS 0, push 0\n")
    assert list(tmp_path.iterdir()) == []


def test_the_programs_work_one_after_another_in_practice(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    report = run(tmp_path, "practice", "deskflow.daily", "turns")
    assert report == (
        "Open tickets\n  Technical: 1, late 0, soon 0\nSent: email 0, chat 0, SMS 0, push 0\n"
    )
    page = run(tmp_path, "practice", "deskflow.answer", "2", "Try it again.")
    assert "waiting for the customer" in page
    files = sorted(file.name for file in tmp_path.iterdir())
    assert files == ["practice.db", "practice.log"]


def test_an_agent_opens_a_ticket_for_a_customer(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(
        tmp_path,
        "practice",
        "deskflow.new",
        "ben@example.com",
        "I forgot my password",
        "password",
        "normal",
    )
    assert "Ticket 3: I forgot my password" in page
    assert "within 4 h" in page


def test_a_template_opens_a_ticket_for_every_address(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    both = ["ben@example.com", "ada@example.com"]
    pages = run(tmp_path, "practice", "deskflow.repeat", "password", *both)
    assert "Ticket 3: I forgot my password\n" in pages
    assert "Ticket 4: I forgot my password\n" in pages
    run(tmp_path, "practice", "deskflow.daily", "turns")
    third = run(
        tmp_path, "practice", "deskflow.look", "3", "customer", "Grace"
    )
    fourth = run(
        tmp_path, "practice", "deskflow.look", "4", "customer", "Omar"
    )
    assert third.endswith("  customer  Ben, ben@example.com\n")
    assert fourth.endswith("  customer  Ada, ada@example.com\n")


def test_a_closed_ticket_is_repeated_as_a_new_one(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(
        tmp_path, "practice", "deskflow.repeat", "1", "ben@example.com"
    )
    assert "Ticket 3: Refund for order 1042\n" in page
    assert "agent     nobody yet" in page
    assert "status    open" in page


def test_a_business_customer_gets_one_more_step(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    both = ["ben@example.com", "ada@example.com"]
    pages = run(tmp_path, "practice", "deskflow.repeat", "password", *both)
    assert pages.count("Call back in an hour") == 1
    assert "step 4    Call back in an hour\nSent: " in pages


def test_the_overview_reads_the_tickets_of_the_desk(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    printed = run(tmp_path, "practice", "deskflow.overview")
    assert "    slow      1\n" in printed


def test_a_page_names_the_customer_only_on_request(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(tmp_path, "practice", "deskflow.look", "2")
    assert page.startswith("Ticket 2: The app is slow\n")
    assert "Ben" not in page
    more = run(tmp_path, "practice", "deskflow.look", "2", "customer", "Omar")
    assert more == page + "  customer  Ben, ben@example.com\n"


@pytest.mark.parametrize("word", ["customer", "greeting"])
def test_another_agent_may_not_see_the_customer(
    tmp_path: Path, word: str
) -> None:
    run(tmp_path, "practice", "deskflow")
    printed = run(tmp_path, "practice", "deskflow.look", "2", word, "Mia")
    assert printed.endswith(f"  {word}  you may not see this customer\n")
    assert "Ben" not in printed


def test_an_agent_gets_the_first_words_of_an_answer(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    printed = run(
        tmp_path, "practice", "deskflow.look", "2", "greeting", "Omar"
    )
    assert printed.endswith("  greeting  Hello Ben,\n")


def test_a_look_at_a_ticket_changes_nothing(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    call = ["ada@example.com", "The app is slow", "slow", "normal"]
    run(tmp_path, "practice", "deskflow.new", *call)
    first = run(tmp_path, "practice", "deskflow.look", "3")
    second = run(tmp_path, "practice", "deskflow.look", "3")
    assert "  status    open\n" in first
    assert second == first


def test_a_new_customer_is_on_the_list(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    cleo = ["Cleo", "cleo@example.com"]
    printed = run(tmp_path, "practice", "deskflow.signup", *cleo)
    assert printed == "Cleo is on the list: cleo@example.com\n"
    call = ["cleo@example.com", "I cannot log in", "login", "normal"]
    page = run(tmp_path, "practice", "deskflow.new", *call)
    assert page.startswith("Ticket 3: I cannot log in\n")


def test_three_more_hours_are_on_the_page(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(tmp_path, "practice", "deskflow.later", "2", "3h")
    assert "  answer    within 27 h\n" in page


def test_the_hours_in_the_place_of_the_ticket_change_nothing(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    before = run(tmp_path, "practice", "deskflow.look", "2")
    with pytest.raises(subprocess.CalledProcessError):
        run(tmp_path, "practice", "deskflow.later", "3h", "2")
    assert run(tmp_path, "practice", "deskflow.look", "2") == before


def test_an_outage_gives_every_open_ticket_more_time(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    call = ["ada@example.com", "The app crashes", "crash", "urgent"]
    run(tmp_path, "practice", "deskflow.new", *call)
    printed = run(tmp_path, "practice", "deskflow.outage", "2h")
    assert printed == "Tickets with a new deadline: 2\n"
    page = run(tmp_path, "practice", "deskflow.look", "3")
    assert "  answer    within 3 h\n" in page


def test_a_minus_stops_the_outage_before_any_ticket_changes(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    before = run(tmp_path, "practice", "deskflow.look", "2")
    with pytest.raises(subprocess.CalledProcessError):
        run(tmp_path, "practice", "deskflow.outage", "-2h")
    assert run(tmp_path, "practice", "deskflow.look", "2") == before


def test_two_finished_tickets_are_closed_with_one_command(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    call = ["ada@example.com", "I cannot log in", "login", "normal"]
    run(tmp_path, "practice", "deskflow.new", *call)
    printed = run(tmp_path, "practice", "deskflow.close", "2", "3")
    assert printed.startswith("Ticket 2 is closed\nTicket 3 is closed\n")


def test_a_ticket_that_comes_back_has_an_agent_again(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(tmp_path, "practice", "deskflow.reopen", "1", "Omar")
    assert "  agent     Omar\n" in page
    report = run(tmp_path, "practice", "deskflow.daily", "turns")
    assert "  Billing: 1," in report


def test_a_customer_who_writes_back_is_heard(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    run(tmp_path, "practice", "deskflow.answer", "2", "Try it again.")
    page = run(tmp_path, "practice", "deskflow.receive", "2", "It is slow.")
    assert "  status    in progress\n" in page
    assert "waits for" not in page


def test_a_ticket_on_hold_goes_on_when_the_customer_writes(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    page = run(tmp_path, "practice", "deskflow.hold", "2", "Fast Hosting")
    assert "  status    on hold\n  waits for Fast Hosting\n" in page
    page = run(tmp_path, "practice", "deskflow.receive", "2", "It is slow.")
    assert "  status    in progress\n" in page
    assert "waits for" not in page


def test_the_morning_starts_only_if_somebody_picks_a_way(
    tmp_path: Path,
) -> None:
    run(tmp_path, "practice", "deskflow")
    both = ["ben@example.com", "ada@example.com"]
    run(tmp_path, "practice", "deskflow.repeat", "password", *both)
    for words in [[], ["Grace"]]:
        with pytest.raises(subprocess.CalledProcessError):
            run(tmp_path, "practice", "deskflow.daily", *words)
    assert "nobody yet" in run(tmp_path, "practice", "deskflow.look", "3")
    printed = run(tmp_path, "practice", "deskflow.daily", "fewest")
    assert printed.startswith("Ticket 3: Grace\nTicket 4: Mia\n")


def test_a_refund_waits_for_the_person_who_decides(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    printed = run(tmp_path, "practice", "deskflow.refund", "1", "20", "Omar")
    assert printed.startswith("Ticket 1, 20 euros: Omar decides\n")
    printed = run(tmp_path, "practice", "deskflow.refund", "1", "900", "Omar")
    assert printed.startswith("Ticket 1, 900 euros: Theo decides\n")


def test_no_ticket_goes_up_right_after_the_demo(tmp_path: Path) -> None:
    run(tmp_path, "practice", "deskflow")
    printed = run(tmp_path, "practice", "deskflow.escalate")
    assert printed == "Sent: email 0, chat 0, SMS 0, push 0\n"
