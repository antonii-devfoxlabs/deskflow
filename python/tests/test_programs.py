"""The programs, started the way a person starts them."""

import os
import subprocess
import sys
from pathlib import Path

PROJECT = Path(__file__).parents[1]


def run(folder: Path, mode: str, program: str, *words: str) -> str:
    """Start a program in this folder, and give back what it prints."""
    settings = {"DESKFLOW_MODE": mode, "PYTHONPATH": str(PROJECT)}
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
    assert printed.endswith("Emails sent: 0\n")
    assert list(tmp_path.iterdir()) == []
