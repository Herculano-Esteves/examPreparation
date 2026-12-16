"""
tests/e2e/test_practice_hub.py
------------------------------
E2E automated tests for the Subject Practice Hub:
- Zero state display
- Launching targeted sessions for Difficult Questions
- Launching targeted sessions for Incorrect Questions
"""

import json
import re

try:
    import pytest
    from playwright.sync_api import Page, expect
except ImportError:
    import unittest
    raise unittest.SkipTest("Playwright and Pytest are installed inside .venv; run via .\\.venv\\Scripts\\pytest tests/e2e")


def test_practice_hub_zero_state(page: Page, base_url: str):
    """
    Verifies that when no questions are flagged as difficult or incorrect,
    the Practice Hub displays 0 count and disabled buttons.
    """
    page.goto(base_url)

    # Enter ADI course
    page.locator("#cadeiras-grid .exam-list-row:has-text('ADI')").click()
    expect(page.locator("#exams-grid .exam-list-row").first).to_be_visible(timeout=5000)

    # Difficult questions counter
    diff_count = page.locator("#practice-difficult-count-text")
    expect(diff_count).to_contain_text("0")

    # Incorrect questions counter
    inc_count = page.locator("#practice-incorrect-count-text")
    expect(inc_count).to_contain_text("0")

    # Launch buttons should be disabled
    btn_diff = page.locator("#btn-practice-difficult")
    expect(btn_diff).to_be_disabled()

    btn_inc = page.locator("#btn-practice-incorrect")
    expect(btn_inc).to_be_disabled()




def test_practice_difficult_questions_session(page: Page, base_url: str):
    """
    Tests pre-flagging a difficult question in localStorage,
    asserting the Practice Hub counter displays 1, launching the session,
    and verifying the exam solver loads only that question.
    """
    page.goto(base_url)

    # Pre-configure 1 difficult question for ADI ExameADI1
    page.evaluate("""() => {
        localStorage.setItem('simulador_perguntas_dificeis', JSON.stringify({
            'ExameADI1': [0]
        }));
    }""")

    # Reload and navigate into ADI
    page.goto(base_url)
    page.locator("#cadeiras-grid .exam-list-row:has-text('ADI')").click()
    expect(page.locator("#exams-grid .exam-list-row").first).to_be_visible(timeout=5000)

    # Verify Difficult count is 1
    diff_count = page.locator("#practice-difficult-count-text")
    expect(diff_count).to_contain_text("1")

    # Launch practice session
    btn_diff = page.locator("#btn-practice-difficult")
    expect(btn_diff).not_to_have_class(re.compile(r"btn-practice-disabled"))
    btn_diff.click()

    # Verify session solver is active
    expect(page.locator("#screen-exam")).to_be_visible()
    expect(page.locator("#question-counter")).to_contain_text("Questão 1 de 1")


def test_practice_incorrect_questions_session(page: Page, base_url: str):
    """
    Tests pre-configuring an incorrect answer in localStorage,
    asserting the Incorrect counter displays 1, and launching the corrective session.
    """
    page.goto(base_url)

    # Pre-configure QuestionStatus.INCORRECT (value = 2) for ExameADI1 question 0
    page.evaluate("""() => {
        localStorage.setItem('simulador_historico_exames', JSON.stringify({
            'ExameADI1': [2]
        }));
    }""")

    page.goto(base_url)
    page.locator("#cadeiras-grid .exam-list-row:has-text('ADI')").click()
    expect(page.locator("#exams-grid .exam-list-row").first).to_be_visible(timeout=5000)

    # Verify Incorrect count is 1
    inc_count = page.locator("#practice-incorrect-count-text")
    expect(inc_count).to_contain_text("1")

    # Launch incorrect practice session
    btn_inc = page.locator("#btn-practice-incorrect")
    expect(btn_inc).not_to_have_class(re.compile(r"btn-practice-disabled"))
    btn_inc.click()


    # Verify session solver is active
    expect(page.locator("#screen-exam")).to_be_visible()
    expect(page.locator("#question-counter")).to_contain_text("Questão 1 de 1")


def test_per_exam_round_fire_button_scopes_only_that_exam(page: Page, base_url: str):
    """
    Verifies every exam card has a round fire button (.btn-card-difficult) that:
    - Is disabled when that specific exam has 0 difficult questions (and clicking doesn't open the exam)
    - Launches ONLY that exam's difficult questions (not the whole subject's difficult questions).
    """
    page.goto(base_url)

    # Pre-flag 1 difficult question in ExameADI1 and 2 in ExameADI2 (3 total in ADI)
    page.evaluate("""() => {
        localStorage.setItem('simulador_perguntas_dificeis', JSON.stringify({
            'ExameADI1': [0],
            'ExameADI2': [0, 1]
        }));
    }""")

    page.goto(base_url)
    page.locator("#cadeiras-grid .exam-list-row:has-text('ADI')").click()
    expect(page.locator("#exams-grid .exam-list-row").first).to_be_visible(timeout=5000)

    # Subject sidebar shows all 3
    expect(page.locator("#practice-difficult-count-text")).to_contain_text("3")

    row1 = page.locator("#exams-grid .exam-list-row:has-text('Exame ADI 1 (')").first
    row2 = page.locator("#exams-grid .exam-list-row:has-text('Exame ADI 2 (')").first
    row3 = page.locator("#exams-grid .exam-list-row:has-text('Exame ADI 10 (')").first

    btn1 = row1.locator(".btn-card-difficult")
    btn2 = row2.locator(".btn-card-difficult")
    btn3 = row3.locator(".btn-card-difficult")

    expect(btn1).to_be_enabled()
    expect(btn1.locator(".btn-card-difficult-count")).to_have_text("1")
    expect(btn2).to_be_enabled()
    expect(btn2.locator(".btn-card-difficult-count")).to_have_text("2")
    expect(btn3).to_be_disabled()

    # Clicking disabled fire button on Exame 3 must stay on menu
    btn3.click(force=True)
    expect(page.locator("#screen-menu")).to_be_visible()

    # Clicking fire button on Exame 1 opens ONLY Exame 1's 1 difficult question
    btn1.click()
    expect(page.locator("#screen-exam")).to_be_visible()
    expect(page.locator("#question-counter")).to_contain_text("Questão 1 de 1")
    expect(page.locator("#current-exam-title")).to_contain_text("Exame ADI 1")
