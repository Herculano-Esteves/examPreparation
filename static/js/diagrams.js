/**
 * diagrams.js
 * -----------
 * Lazy-loaded, XSS-safe offline diagram (Mermaid) and chart (Chart.js) renderer.
 * Vendor bundles live locally under static/vendor/ with zero external network calls.
 */

import { t } from './i18n.js';
import { syncExamSplitLayout } from './layout.js';

const VENDOR_URLS = Object.freeze({
    mermaid: 'static/vendor/mermaid/mermaid.min.js',
    chart: 'static/vendor/chartjs/chart.umd.min.js'
});

const ALLOWED_CHART_TYPES = new Set([
    'line',
    'bar',
    'scatter',
    'pie',
    'doughnut',
    'radar',
    'polarArea'
]);

const DEFAULT_PALETTE = ['#ef4444', '#e2e8f0', '#3b82f6', '#10b981', '#f59e0b', '#a78bfa'];

const scriptLoadPromises = new Map();
let mermaidInitialized = false;
let mermaidIdCounter = 0;

/**
 * Resolves the target root element for diagram scanning.
 *
 * @param {HTMLElement|string|null} target
 * @returns {HTMLElement|null}
 */
function resolveContainer(target) {
    if (typeof document === 'undefined') return null;
    if (typeof target === 'string') return document.querySelector(target);
    if (target) return target;
    return document.querySelector('.exam-split-container') ||
           document.querySelector('.question-card') ||
           document.body;
}

/**
 * Dynamically injects a self-hosted vendor script once and caches the promise.
 *
 * @param {'mermaid'|'chart'} vendorKey
 * @param {() => boolean} isReadyFn
 * @returns {Promise<void>}
 */
function loadVendorScriptOnce(vendorKey, isReadyFn) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return Promise.reject(new Error('Browser environment required'));
    }
    if (isReadyFn()) {
        return Promise.resolve();
    }
    if (scriptLoadPromises.has(vendorKey)) {
        return scriptLoadPromises.get(vendorKey);
    }

    const src = VENDOR_URLS[vendorKey];
    const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => {
            if (isReadyFn()) {
                resolve();
            } else {
                scriptLoadPromises.delete(vendorKey);
                reject(new Error(`Loaded ${src} but global object is unavailable`));
            }
        };
        script.onerror = () => {
            scriptLoadPromises.delete(vendorKey);
            reject(new Error(`Failed to load ${src}`));
        };
        document.head.appendChild(script);
    });

    scriptLoadPromises.set(vendorKey, promise);
    return promise;
}

/**
 * Initializes Mermaid once with strict XSS security and dark slate styling.
 */
function ensureMermaidInitialized() {
    if (mermaidInitialized || !window.mermaid) return;
    window.mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        theme: 'base',
        themeVariables: {
            darkMode: true,
            background: 'transparent',
            primaryColor: '#1e1b2e',
            primaryTextColor: '#f4f4f5',
            primaryBorderColor: '#8b5cf6',
            lineColor: '#94a3b8',
            secondaryColor: '#18181c',
            tertiaryColor: '#27272a',
            actorBkg: '#1e1b2e',
            actorBorder: '#8b5cf6',
            actorTextColor: '#ffffff',
            signalColor: '#e2e8f0',
            signalTextColor: '#e2e8f0',
            labelBoxBkgColor: '#18181c',
            labelBoxBorderColor: '#64748b',
            labelTextColor: '#e2e8f0',
            noteBkgColor: '#27272a',
            noteBorderColor: '#f59e0b',
            noteTextColor: '#f4f4f5',
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px'
        },
        flowchart: {
            htmlLabels: false,
            useMaxWidth: true,
            curve: 'basis'
        },
        sequence: {
            useMaxWidth: true,
            mirrorActors: false
        }
    });
    mermaidInitialized = true;
}

/**
 * Recursively strips prototype-pollution keys and ensures plain JSON primitives/objects.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
function sanitizeJsonValue(value) {
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(sanitizeJsonValue);
    }
    if (typeof value === 'object') {
        const clean = {};
        for (const [k, v] of Object.entries(value)) {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
            if (typeof v === 'function') continue;
            clean[k] = sanitizeJsonValue(v);
        }
        return clean;
    }
    return undefined;
}

/**
 * Builds a dark-theme-ready Chart.js configuration from parsed JSON block data.
 *
 * @param {object} rawConfig
 * @returns {object}
 */
function buildChartConfig(rawConfig) {
    const clean = sanitizeJsonValue(rawConfig);
    if (!clean || typeof clean !== 'object' || Array.isArray(clean)) {
        throw new Error('Chart config must be a JSON object');
    }

    const chartType = ALLOWED_CHART_TYPES.has(clean.type) ? clean.type : 'line';
    if (!clean.data || typeof clean.data !== 'object' || !Array.isArray(clean.data.datasets)) {
        throw new Error('Chart config requires data.datasets array');
    }

    const datasets = clean.data.datasets.map((ds, idx) => {
        const color = ds.borderColor || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
        return {
            borderWidth: 2.5,
            pointRadius: chartType === 'line' ? 3 : undefined,
            ...ds,
            borderColor: color,
            backgroundColor: ds.backgroundColor || (chartType === 'line' ? `${color}22` : `${color}88`)
        };
    });

    const userOpts = (clean.options && typeof clean.options === 'object') ? clean.options : {};
    const userPlugins = (userOpts.plugins && typeof userOpts.plugins === 'object') ? userOpts.plugins : {};
    const userScales = (userOpts.scales && typeof userOpts.scales === 'object') ? userOpts.scales : {};

    const isCartesian = chartType === 'line' || chartType === 'bar' || chartType === 'scatter';
    const scales = isCartesian ? {
        x: {
            ...(userScales.x || {}),
            ticks: { color: '#cbd5e1', ...(userScales.x?.ticks || {}) },
            grid: { color: 'rgba(255, 255, 255, 0.08)', ...(userScales.x?.grid || {}) },
            title: userScales.x?.title
                ? { color: '#e2e8f0', font: { size: 12, weight: '600' }, ...userScales.x.title }
                : undefined
        },
        y: {
            ...(userScales.y || {}),
            ticks: { color: '#cbd5e1', ...(userScales.y?.ticks || {}) },
            grid: { color: 'rgba(255, 255, 255, 0.08)', ...(userScales.y?.grid || {}) },
            title: userScales.y?.title
                ? { color: '#e2e8f0', font: { size: 12, weight: '600' }, ...userScales.y.title }
                : undefined
        }
    } : userScales;

    return {
        type: chartType,
        data: {
            ...clean.data,
            datasets
        },
        options: {
            ...userOpts,
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales,
            plugins: {
                ...userPlugins,
                legend: {
                    position: 'top',
                    ...(userPlugins.legend || {}),
                    labels: {
                        color: '#e2e8f0',
                        usePointStyle: true,
                        boxWidth: 10,
                        ...(userPlugins.legend?.labels || {})
                    }
                },
                title: userPlugins.title
                    ? { color: '#f8fafc', font: { size: 13, weight: '600' }, ...userPlugins.title }
                    : undefined,
                tooltip: {
                    backgroundColor: 'rgba(15, 15, 19, 0.94)',
                    titleColor: '#ffffff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(139, 92, 246, 0.45)',
                    borderWidth: 1,
                    ...(userPlugins.tooltip || {})
                }
            }
        }
    };
}

/**
 * Marks a diagram card as failed and exposes the sanitized fallback definition.
 *
 * @param {HTMLElement} card
 */
function markCardError(card) {
    if (!card || !card.isConnected) return;
    card.dataset.rendered = 'error';
    card.classList.remove('is-rendered');
    card.classList.add('is-error');
    const statusEl = card.querySelector('.diagram-status');
    if (statusEl) {
        statusEl.textContent = t('diagram_render_error');
    }
}

/**
 * Renders all pending Mermaid diagram cards within the container.
 *
 * @param {HTMLElement[]} cards
 */
async function renderMermaidCards(cards) {
    if (!cards.length) return;
    try {
        await loadVendorScriptOnce('mermaid', () => typeof window.mermaid?.render === 'function');
        ensureMermaidInitialized();
    } catch (err) {
        console.warn('[Diagrams] Mermaid load error:', err);
        cards.forEach(markCardError);
        return;
    }

    for (const card of cards) {
        if (!card.isConnected) continue;
        const codeEl = card.querySelector('.diagram-fallback-code code');
        const source = codeEl ? codeEl.textContent.trim() : '';
        if (!source) {
            markCardError(card);
            continue;
        }

        const statusEl = card.querySelector('.diagram-status');
        if (statusEl) statusEl.textContent = t('diagram_loading');

        try {
            const renderId = `mermaid-diagram-${++mermaidIdCounter}`;
            const { svg } = await window.mermaid.render(renderId, source);
            if (!card.isConnected) continue;

            const oldVisual = card.querySelector('.diagram-visual');
            if (oldVisual) oldVisual.remove();

            const visual = document.createElement('div');
            visual.className = 'diagram-visual diagram-mermaid-visual';
            visual.setAttribute('role', 'img');
            visual.setAttribute('aria-label', t('diagram_mermaid_aria'));
            visual.innerHTML = svg;

            card.appendChild(visual);
            card.dataset.rendered = 'true';
            card.classList.remove('is-error');
            card.classList.add('is-rendered');
        } catch (err) {
            console.warn('[Diagrams] Mermaid render error:', err);
            markCardError(card);
        }
    }
}

/**
 * Renders all pending Chart.js cards within the container.
 *
 * @param {HTMLElement[]} cards
 */
async function renderChartCards(cards) {
    if (!cards.length) return;
    try {
        await loadVendorScriptOnce('chart', () => typeof window.Chart === 'function');
    } catch (err) {
        console.warn('[Diagrams] Chart.js load error:', err);
        cards.forEach(markCardError);
        return;
    }

    for (const card of cards) {
        if (!card.isConnected) continue;
        const codeEl = card.querySelector('.diagram-fallback-code code');
        const rawSource = codeEl ? codeEl.textContent.trim() : '';
        if (!rawSource) {
            markCardError(card);
            continue;
        }

        const statusEl = card.querySelector('.diagram-status');
        if (statusEl) statusEl.textContent = t('diagram_loading');

        try {
            const parsed = JSON.parse(rawSource);
            const chartConfig = buildChartConfig(parsed);

            const oldVisual = card.querySelector('.diagram-visual');
            if (oldVisual) {
                const oldCanvas = oldVisual.querySelector('canvas');
                if (oldCanvas && typeof window.Chart.getChart === 'function') {
                    const prevChart = window.Chart.getChart(oldCanvas);
                    if (prevChart) prevChart.destroy();
                }
                oldVisual.remove();
            }

            const wrapper = document.createElement('div');
            wrapper.className = 'diagram-visual diagram-chart-wrapper';
            if (typeof parsed.height === 'number' && parsed.height >= 160 && parsed.height <= 460) {
                wrapper.style.height = `${Math.round(parsed.height)}px`;
            }

            const canvas = document.createElement('canvas');
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', t('diagram_chart_aria'));
            wrapper.appendChild(canvas);
            card.appendChild(wrapper);

            new window.Chart(canvas, chartConfig);
            card.dataset.rendered = 'true';
            card.classList.remove('is-error');
            card.classList.add('is-rendered');
        } catch (err) {
            console.warn('[Diagrams] Chart.js render error:', err);
            markCardError(card);
        }
    }
}

/**
 * Scans a DOM container for unrendered mermaid/chart diagram cards and renders them lazily.
 * Re-syncs the split-pane scroll layout once visuals finish mounting.
 *
 * @param {HTMLElement|string|null} [target=null]
 * @returns {Promise<void>}
 */
export async function renderDiagrams(target = null) {
    const root = resolveContainer(target);
    if (!root) return;

    const pendingCards = Array.from(
        root.querySelectorAll('.diagram-card[data-diagram-type]:not([data-rendered="true"])')
    );
    if (!pendingCards.length) return;

    const mermaidCards = pendingCards.filter(el => el.dataset.diagramType === 'mermaid');
    const chartCards = pendingCards.filter(el => el.dataset.diagramType === 'chart');

    await Promise.all([
        renderMermaidCards(mermaidCards),
        renderChartCards(chartCards)
    ]);

    syncExamSplitLayout();
}
