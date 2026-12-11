/**
 * renderer.js
 * -----------
 * Unified Rich Text, Markdown, Code Highlighting, and KaTeX Math Rendering Engine.
 * Provides atomic parsing and mathematical formula rendering across questions,
 * feedback banners, explanations, and headers.
 */

import { escapeHTML } from './utils.js';
import { renderDiagrams } from './diagrams.js';

/**
 * Standard KaTeX delimiter configuration.
 */
export const KATEX_CONFIG = Object.freeze({
    delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }
    ],
    ignoredClasses: ['diagram-card'],
    throwOnError: false,
    errorColor: '#ef4444'
});

export { parseMarkdown as renderMarkdown };

/**
 * Applies inline Markdown formatting (**bold**, *italic*, ~~strike~~, `code`)
 * to an already HTML-escaped string.
 *
 * @param {string} escapedText
 * @returns {string}
 */
function formatInlineMarkdown(escapedText) {
    let text = escapedText;

    // **bold**
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // *italic*
    text = text.replace(/\*([^\*\n]+?)\*/g, '<em>$1</em>');

    // ~~strikethrough~~
    text = text.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // `inline code`
    text = text.replace(/`([^`\n]+?)`/g, '<code class="inline-code">$1</code>');

    return text;
}

/**
 * Formats a non-table Markdown text segment (inline rules, blockquotes, line breaks).
 *
 * @param {string} escapedText
 * @param {boolean} isPreformatted
 * @returns {string}
 */
function formatTextChunk(escapedText, isPreformatted) {
    if (!escapedText) return '';

    let partText = formatInlineMarkdown(escapedText);

    // > blockquotes (at start of line)
    partText = partText.replace(/(?:^|\n)&gt;\s?(.*?)(?=\n|$)/g, '\n<blockquote class="md-blockquote">$1</blockquote>');

    if (!isPreformatted) {
        partText = partText.replace(/\n/g, '<br>');
    }

    return partText;
}

/**
 * Splits a Markdown table line into trimmed cell strings, respecting escaped pipes (\|)
 * and pipes inside inline code spans (`...`).
 *
 * @param {string} line
 * @returns {string[]}
 */
function splitTableCells(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith('|')) {
        trimmed = trimmed.slice(1);
    }
    if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
        trimmed = trimmed.slice(0, -1);
    }

    const cells = [];
    let current = '';
    let inInlineCode = false;

    for (let i = 0; i < trimmed.length; i++) {
        const ch = trimmed[i];
        if (ch === '\\' && trimmed[i + 1] === '|') {
            current += '|';
            i++;
            continue;
        }
        if (ch === '`') {
            inInlineCode = !inInlineCode;
            current += ch;
            continue;
        }
        if (ch === '|' && !inInlineCode) {
            cells.push(current.trim());
            current = '';
            continue;
        }
        current += ch;
    }
    cells.push(current.trim());
    return cells;
}

/**
 * Validates a Markdown table separator row (e.g. |---|---| or | :--- | :---: | ---: |)
 * and returns column alignments, or null if the line is not a valid separator.
 *
 * @param {string} separatorLine
 * @param {number} expectedCols
 * @returns {string[]|null}
 */
function parseTableAlignments(separatorLine, expectedCols) {
    if (!separatorLine || !separatorLine.includes('|')) return null;

    const cells = splitTableCells(separatorLine);
    if (cells.length !== expectedCols || cells.length === 0) return null;

    const alignments = [];
    for (const cell of cells) {
        if (!/^:?-{2,}:?$/.test(cell)) {
            return null;
        }
        if (cell.startsWith(':') && cell.endsWith(':')) {
            alignments.push('center');
        } else if (cell.endsWith(':')) {
            alignments.push('right');
        } else if (cell.startsWith(':')) {
            alignments.push('left');
        } else {
            alignments.push('');
        }
    }
    return alignments;
}

/**
 * Renders a parsed Markdown table into a scrollable responsive HTML table.
 *
 * @param {string[]} headerCells
 * @param {string[]} alignments
 * @param {string[][]} bodyRows
 * @returns {string}
 */
function buildTableHTML(headerCells, alignments, bodyRows) {
    const renderCells = (cells, tag) => cells.map((cell, colIdx) => {
        const align = alignments[colIdx];
        const alignAttr = align ? ` style="text-align: ${align};"` : '';
        return `<${tag}${alignAttr}>${formatInlineMarkdown(cell)}</${tag}>`;
    }).join('');

    const thead = `<thead><tr>${renderCells(headerCells, 'th')}</tr></thead>`;
    const tbodyRows = bodyRows.map((row) => {
        const padded = headerCells.map((_, colIdx) => row[colIdx] ?? '');
        return `<tr>${renderCells(padded, 'td')}</tr>`;
    }).join('');
    const tbody = tbodyRows ? `<tbody>${tbodyRows}</tbody>` : '';

    return `<div class="md-table-wrapper"><table class="md-table">${thead}${tbody}</table></div>`;
}

/**
 * Parses Markdown content outside fenced code blocks, extracting GFM tables
 * and applying inline/blockquote formatting to remaining text.
 *
 * @param {string} rawSegment
 * @param {boolean} isPreformatted
 * @returns {string}
 */
function parseMarkdownSegment(rawSegment, isPreformatted) {
    const escaped = escapeHTML(rawSegment);
    const lines = escaped.split('\n');
    const chunks = [];
    let pendingLines = [];

    const flushPending = () => {
        if (pendingLines.length === 0) return;
        chunks.push(formatTextChunk(pendingLines.join('\n'), isPreformatted));
        pendingLines = [];
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (i + 1 < lines.length && line.includes('|')) {
            const headerCells = splitTableCells(line);
            const alignments = headerCells.length > 0
                ? parseTableAlignments(lines[i + 1], headerCells.length)
                : null;

            if (alignments) {
                while (pendingLines.length > 0 && pendingLines[pendingLines.length - 1].trim() === '') {
                    pendingLines.pop();
                }
                flushPending();

                const bodyRows = [];
                let rowIdx = i + 2;
                while (rowIdx < lines.length && lines[rowIdx].trim() !== '' && lines[rowIdx].includes('|')) {
                    bodyRows.push(splitTableCells(lines[rowIdx]));
                    rowIdx++;
                }

                chunks.push(buildTableHTML(headerCells, alignments, bodyRows));

                while (rowIdx < lines.length && lines[rowIdx].trim() === '') {
                    rowIdx++;
                }
                i = rowIdx - 1;
                continue;
            }
        }
        pendingLines.push(line);
    }

    flushPending();
    return chunks.join('');
}

/**
 * Parses Markdown syntax into safe, semantic HTML:
 * - Fenced code blocks (```lang ... ```) with header label
 * - Markdown tables (| Header | ... | \n |---|---| \n | Cell | ... |)
 * - **bold** → <strong>
 * - *italic* → <em>
 * - `inline code` → <code class="inline-code">
 * - ~~strikethrough~~ → <del>
 * - > blockquotes → <blockquote>
 * - Preserves newlines safely as <br> outside code blocks and tables
 *
 * @param {string} text - Raw markdown string
 * @param {boolean} [isPreformatted=false] - If true, newline conversion to <br> is skipped
 * @returns {string} Safe HTML string
 */
export function parseMarkdown(text, isPreformatted = false) {
    if (!text) return '';

    const parts = String(text).split('```');
    let result = '';

    for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 1) {
            // Inside a fenced code block
            const blockContent = parts[i];
            const firstLineBreak = blockContent.indexOf('\n');
            let lang = '';
            let code = blockContent;

            if (firstLineBreak > -1) {
                const potentialLang = blockContent.substring(0, firstLineBreak).trim();
                // Check if the first line is a valid language token (e.g. python, bash, json, js, c, cpp)
                if (potentialLang && /^[a-zA-Z0-9_-]+$/.test(potentialLang)) {
                    lang = potentialLang;
                    code = blockContent.substring(firstLineBreak + 1);
                }
            }

            const normalizedLang = lang.toLowerCase();
            if (normalizedLang === 'mermaid' || normalizedLang === 'chart') {
                result += `<div class="diagram-card diagram-${normalizedLang}-card" data-diagram-type="${normalizedLang}"><div class="diagram-status"></div><pre class="diagram-fallback-code"><code>${escapeHTML(code.trim())}</code></pre></div>`;
            } else {
                const headerHTML = lang
                    ? `<div class="code-block-header"><span class="code-lang-label">${escapeHTML(normalizedLang)}</span></div>`
                    : '';

                result += `<pre class="code-block${lang ? ` lang-${escapeHTML(lang)}` : ''}">${headerHTML}<code>${escapeHTML(code.trim())}</code></pre>`;
            }
        } else {
            result += parseMarkdownSegment(parts[i], isPreformatted);
        }
    }

    return result;
}

/**
 * Safely renders mathematical equations using KaTeX auto-renderer on a target container.
 *
 * @param {HTMLElement|string} [target] - DOM element or CSS selector. Defaults to document.body.
 * @param {object} [customConfig] - Optional custom KaTeX delimiters or options.
 */
export function renderMath(target = null, customConfig = null) {
    if (typeof window === 'undefined' || typeof window.renderMathInElement !== 'function') {
        return;
    }

    let element = target;
    if (typeof target === 'string') {
        element = document.querySelector(target);
    } else if (!element) {
        element = document.querySelector('.exam-split-container') ||
                  document.querySelector('.question-card') ||
                  document.body;
    }

    if (!element) return;

    try {
        window.renderMathInElement(element, customConfig || KATEX_CONFIG);
    } catch (mathErr) {
        console.warn('[Renderer] KaTeX math rendering warning:', mathErr);
    }
}

/**
 * Atomically renders Rich Text Markdown into a DOM element and immediately applies KaTeX math.
 *
 * @param {string} rawText - Raw content with Markdown and/or LaTeX formulas ($...$ or $$...$$)
 * @param {HTMLElement} targetElement - DOM element receiving the parsed HTML
 * @param {object} [options]
 * @param {boolean} [options.isPreformatted=false] - Whether to preserve newlines as-is
 * @param {boolean} [options.renderMath=true] - Whether to trigger KaTeX after injecting HTML
 */
export function renderRichText(rawText, targetElement, options = {}) {
    if (!targetElement) return;

    const isPreformatted = options.isPreformatted || false;
    const shouldRenderMath = options.renderMath !== undefined ? options.renderMath : true;
    const shouldRenderDiagrams = options.renderDiagrams !== undefined ? options.renderDiagrams : true;

    targetElement.innerHTML = parseMarkdown(rawText, isPreformatted);

    if (shouldRenderMath) {
        renderMath(targetElement);
    }
    if (shouldRenderDiagrams) {
        renderDiagrams(targetElement);
    }
}
