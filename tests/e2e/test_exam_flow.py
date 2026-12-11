"""
tests/e2e/test_exam_flow.py
---------------------------
E2E automated tests for solving exams, question types, feedback,
navigation controls, difficulty toggles, and the results screen.
"""

import re

try:
    import pytest
    from playwright.sync_api import Page, expect
except ImportError:
    import unittest
    raise unittest.SkipTest("Playwright and Pytest are installed inside .venv; run via .\\.venv\\Scripts\\pytest tests/e2e")


def test_solve_multiple_choice_question(page: Page, base_url: str):
    """
    Tests opening a course with multiple choice questions (TSO),
    launching an exam, selecting an option, confirming, and verifying feedback.
    """
    page.goto(base_url)

    # 1. Click TSO course card
    tso_card = page.locator("#cadeiras-grid .exam-list-row:has-text('TSO')")
    expect(tso_card).to_be_visible(timeout=5000)
    tso_card.click()

    # 2. Click the first exam in the list
    first_exam = page.locator("#exams-grid .exam-list-row").first
    expect(first_exam).to_be_visible(timeout=5000)
    first_exam.click()

    # 3. Verify exam screen is active
    expect(page.locator("#screen-exam")).to_be_visible()

    # 4. Locate multiple choice options
    options = page.locator(".option-btn")
    expect(options.first).to_be_visible()

    # 5. Select the first option
    options.first.click()
    expect(options.first).to_have_class(re.compile(r"selected-toggled"))

    # 6. Confirm the selection
    btn_confirm = page.locator(".btn-confirm-answer")
    expect(btn_confirm).to_be_enabled()
    btn_confirm.click()

    # 7. Verify answer feedback banner appears
    feedback = page.locator("#answer-feedback")
    expect(feedback).to_be_visible()
    expect(feedback).not_to_have_class(re.compile(r"\bhidden\b"))


def test_solve_boolean_question(page: Page, base_url: str):
    """
    Tests opening an exam with Boolean (True/False) questions in SSI (Exame Modelo 4),
    selecting V or F, confirming, and verifying feedback.
    """
    page.goto(base_url)

    # 1. Click SSI course card
    ssi_card = page.locator("#cadeiras-grid .exam-list-row:has-text('SSI - ')")
    expect(ssi_card).to_be_visible(timeout=5000)
    ssi_card.click()

    # 2. Click ExameModelo4 which starts with boolean questions
    ssi_exam = page.locator("#exams-grid .exam-list-row:has-text('Modelo 4')").first
    expect(ssi_exam).to_be_visible(timeout=5000)
    ssi_exam.click()


    # 3. Verify exam screen is active
    expect(page.locator("#screen-exam")).to_be_visible()

    # 4. Check for True / False buttons (V and F)
    options = page.locator(".option-btn")
    expect(options).to_have_count(2)

    # 5. Click the first option and confirm
    options.first.click()
    btn_confirm = page.locator(".btn-confirm-answer")
    expect(btn_confirm).to_be_enabled()
    btn_confirm.click()

    # 6. Feedback is shown
    expect(page.locator("#answer-feedback")).to_be_visible()



def test_solve_written_question(page: Page, base_url: str):
    """
    Tests answering an essay / cloze test (escrita) question,
    typing into the textarea, and revealing the expected answer.
    """
    page.goto(base_url)

    # 1. Click ADI course card
    adi_card = page.locator("#cadeiras-grid .exam-list-row:has-text('ADI')")
    expect(adi_card).to_be_visible(timeout=5000)
    adi_card.click()

    # 2. Click ExameADI10 which is composed of escrita questions
    adi_exam = page.locator("#exams-grid .exam-list-row:has-text('Exame ADI 10')").first
    expect(adi_exam).to_be_visible(timeout=5000)
    adi_exam.click()

    expect(page.locator("#screen-exam")).to_be_visible()

    # 3. Verify written question textarea exists
    textarea = page.locator("#written-answer-input")
    expect(textarea).to_be_visible()
    textarea.fill("Regressão linear e hold-out")

    # 4. Click 'Ver Resposta' button to reveal solution
    btn_reveal = page.locator(".btn-reveal")
    expect(btn_reveal).to_be_visible()
    btn_reveal.click()

    # 5. Textarea should now be disabled and feedback visible
    expect(textarea).to_be_disabled()
    expect(page.locator("#answer-feedback")).to_be_visible()


def test_exam_navigation_controls_and_progress(page: Page, base_url: str):
    """
    Tests question navigation (Anterior / Seguinte),
    progress bar updates, and the exit button.
    """
    page.goto(base_url)

    # Enter TSO first exam
    tso_card = page.locator("#cadeiras-grid .exam-list-row:has-text('TSO')")
    tso_card.click()
    page.locator("#exams-grid .exam-list-row").first.click()
    expect(page.locator("#screen-exam")).to_be_visible()

    # Question counter check
    counter = page.locator("#question-counter")
    expect(counter).to_contain_text("Questão 1 de")

    # Click Next (Seguinte)
    btn_next = page.locator("#btn-next")
    expect(btn_next).to_be_visible()
    btn_next.click()

    expect(counter).to_contain_text("Questão 2 de")

    # Click Previous (Anterior)
    btn_prev = page.locator("#btn-prev")
    expect(btn_prev).to_be_visible()
    btn_prev.click()

    expect(counter).to_contain_text("Questão 1 de")

    # Click Exit (Sair) button to return to menu
    btn_exit = page.locator("#btn-exit")
    expect(btn_exit).to_be_visible()
    btn_exit.click()

    expect(page.locator("#screen-menu")).to_be_visible()
    expect(page.locator("#screen-exam")).not_to_be_visible()


def test_toggle_difficult_question(page: Page, base_url: str):
    """
    Tests marking and unmarking a question as difficult using #btn-toggle-difficult.
    """
    page.goto(base_url)

    tso_card = page.locator("#cadeiras-grid .exam-list-row:has-text('TSO')")
    tso_card.click()
    page.locator("#exams-grid .exam-list-row").first.click()
    expect(page.locator("#screen-exam")).to_be_visible()

    btn_diff = page.locator("#btn-toggle-difficult")
    expect(btn_diff).to_be_visible()

    # Toggle to marked (difficult)
    btn_diff.click()
    expect(btn_diff).to_have_class(re.compile(r"is-difficult"))

    # Toggle to unmarked
    btn_diff.click()
    expect(btn_diff).not_to_have_class(re.compile(r"is-difficult"))



def test_exam_completion_and_results_screen(page: Page, base_url: str):
    """
    Tests completing an exam and verifying the results screen metrics,
    score percentage, and returning to the menu.
    """
    page.goto(base_url)

    tso_card = page.locator("#cadeiras-grid .exam-list-row:has-text('TSO')")
    tso_card.click()
    page.locator("#exams-grid .exam-list-row").first.click()
    expect(page.locator("#screen-exam")).to_be_visible()

    # Advance to the last question via script evaluation for fast deterministic test
    page.evaluate("""() => {
        window.__jumpToLastQuestion = function() {
            const { State } = window;
            // Import State from module or trigger via navigation
            State.question.index = State.totalQuestions - 1;
        };
    }""")
    # Or trigger nextQuestion until the last question
    page.evaluate("""async () => {
        const { nextQuestion, renderQuestion } = await import('./static/js/question.js');
        const { State } = await import('./static/js/state.js');
        State.question.index = State.totalQuestions - 1;
        renderQuestion();
    }""")

    # Confirm we are on the last question
    btn_next = page.locator("#btn-next")
    btn_next.click()

    # Verify results screen is displayed
    results_screen = page.locator("#screen-results")
    expect(results_screen).to_be_visible()

    # Verify score percentage and counters exist
    expect(page.locator("#results-score-percentage")).to_be_visible()
    expect(page.locator("#results-correct-count")).to_be_visible()
    expect(page.locator("#results-incorrect-count")).to_be_visible()

    # Click Back to Menu from results
    btn_back_menu = page.locator("#btn-back-menu")
    expect(btn_back_menu).to_be_visible()
    btn_back_menu.click()

    expect(page.locator("#screen-menu")).to_be_visible()
    expect(results_screen).not_to_be_visible()


def test_render_mermaid_diagram_and_chart_offline(page: Page, base_url: str):
    """
    Verifies lazy-loaded offline rendering of Mermaid topologies (Exam 10)
    and Chart.js step plots (Exam 11 Q5) with zero external network requests.
    """
    external_requests = []
    page.on(
        "request",
        lambda req: external_requests.append(req.url)
        if not req.url.startswith(base_url) and not req.url.startswith("data:") and not req.url.startswith("blob:")
        else None,
    )

    page.goto(base_url)

    esr_card = page.locator("#cadeiras-grid .exam-list-row:has-text('ESR')")
    expect(esr_card).to_be_visible(timeout=5000)
    esr_card.click()

    # 1. Exam 10 Q1: Mermaid topology in header + explanation SVG on answer confirmation
    exam10 = page.locator("#exams-grid .exam-list-row:has-text('Exame 10 —')").first
    expect(exam10).to_be_visible(timeout=5000)
    exam10.click()

    expect(page.locator("#screen-exam")).to_be_visible()
    header_svg = page.locator("#question-cabecalho .diagram-mermaid-visual svg")
    expect(header_svg).to_be_visible(timeout=10000)
    expect(page.locator("#question-cabecalho .diagram-card.is-error")).to_have_count(0)

    page.locator(".option-btn").first.click()
    page.locator(".btn-confirm-answer").click()
    feedback_svg = page.locator("#answer-feedback .diagram-mermaid-visual svg")
    expect(feedback_svg).to_be_visible(timeout=10000)
    expect(page.locator("#answer-feedback .diagram-card.is-error")).to_have_count(0)

    # Return to ESR exam list
    page.locator("#btn-exit").click()
    expect(page.locator("#screen-menu")).to_be_visible()

    # 2. Exam 11 Q5: Chart.js cumulative data staircase plot
    exam11 = page.locator("#exams-grid .exam-list-row:has-text('Exame 11 —')").first
    expect(exam11).to_be_visible(timeout=5000)
    exam11.click()
    expect(page.locator("#screen-exam")).to_be_visible()

    page.evaluate("""async () => {
        const { renderQuestion } = await import('./static/js/question.js');
        const { State } = await import('./static/js/state.js');
        State.question.index = 4;
        renderQuestion();
    }""")

    chart_canvas = page.locator("#question-cabecalho .diagram-chart-wrapper canvas")
    expect(chart_canvas).to_be_visible(timeout=10000)
    expect(page.locator("#question-cabecalho .diagram-card.is-error")).to_have_count(0)
    box = chart_canvas.bounding_box()
    assert box is not None and box["width"] > 100 and box["height"] > 100

    assert external_requests == [], f"Unexpected external network calls: {external_requests}"


def test_render_markdown_tables_and_multiline_headers(page: Page, base_url: str):
    """
    Verifies that Markdown tables in question headers and explanations render as
    semantic HTML tables (instead of flat pipe-separated text), preserve multiline
    headers, escape HTML safely, and leave fenced code blocks untouched.
    """
    page.goto(base_url)

    daa_card = page.locator("#cadeiras-grid .exam-list-row:has-text('DAA')")
    expect(daa_card).to_be_visible(timeout=5000)
    daa_card.click()

    exam4 = page.locator("#exams-grid .exam-list-row:has-text('Exame 4 —')").first
    expect(exam4).to_be_visible(timeout=5000)
    exam4.click()
    expect(page.locator("#screen-exam")).to_be_visible()

    # Jump to Q10 (index 9): contains intro text + Markdown table with inline code and KaTeX
    page.evaluate("""async () => {
        const { renderQuestion } = await import('./static/js/question.js');
        const { State } = await import('./static/js/state.js');
        State.question.index = 9;
        renderQuestion();
    }""")

    table = page.locator("#question-cabecalho table.md-table")
    expect(table).to_be_visible(timeout=5000)
    expect(table.locator("thead th")).to_have_count(3)
    expect(table.locator("tbody tr")).to_have_count(5)
    expect(table.locator("thead th").nth(0)).to_have_text("Paciente")
    expect(table.locator("thead th").nth(1)).to_have_text("Weight")
    expect(table.locator("tbody tr").first.locator("td").nth(0)).to_have_text("A")
    expect(table.locator("tbody tr").first.locator("td").nth(1).locator(".katex")).to_be_visible()
    assert "|---|" not in page.locator("#question-cabecalho").inner_text()

    # Verify parseMarkdown edge cases: alignments, inline formatting, XSS escaping, and code fences
    edge_results = page.evaluate("""async () => {
        const { parseMarkdown } = await import('./static/js/renderer.js');
        return {
            aligned: parseMarkdown('| Col1 | Col2 | Col3 |\\n| :--- | :---: | ---: |\\n| **A** | `x | y` | <script>alert(1)</script> |'),
            fenced: parseMarkdown('```text\\n| A | B |\\n|---|---|\\n| 1 | 2 |\\n```'),
            multiline: parseMarkdown('Linha 1\\nLinha 2')
        };
    }""")

    assert '<table class="md-table">' in edge_results["aligned"]
    assert 'text-align: center;' in edge_results["aligned"]
    assert 'text-align: right;' in edge_results["aligned"]
    assert '<strong>A</strong>' in edge_results["aligned"]
    assert '<code class="inline-code">x | y</code>' in edge_results["aligned"]
    assert '&lt;script&gt;alert(1)&lt;/script&gt;' in edge_results["aligned"]
    assert '<script>' not in edge_results["aligned"]

    assert '<table class="md-table">' not in edge_results["fenced"]
    assert '<pre class="code-block lang-text">' in edge_results["fenced"]
    assert 'Linha 1<br>Linha 2' == edge_results["multiline"]
