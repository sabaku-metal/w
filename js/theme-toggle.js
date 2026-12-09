/**
 * Wリーグ 観戦＆データガイド — ライト / ダーク テーマ切替コントローラ
 *
 * - デフォルト: 'light'（従来のフレンチカジュアル・ライトモードを100%維持）
 * - localStorage キー: 'w_league_theme' ('light' | 'dark')
 * - 既存の js/main.js を変更せずに Plotly グラフのダーク/ライト配色も自動追従
 */
(function initThemeToggle() {
    'use strict';

    const THEME_KEY = 'w_league_theme';
    const LIGHT_THEME_COLOR = '#1B2742';
    const DARK_THEME_COLOR = '#0D1321';

    // ダークモード用 Plotly 配色マップ
    const DARK_COLOR_MAP = {
        '#fdfaf6': '#151E30',
        '#f3efea': '#0D1321',
        '#f7f2ec': '#1B263B',
        '#faf8f4': '#1B263B',
        '#ffffff': '#151E30',
        '#fff': '#151E30',
        '#ede8df': '#2A3954',
        '#cfc8bc': '#3E5275',
        '#e5ded6': '#2A3954',
        '#1c2230': '#ECEFF4',
        '#151f33': '#ECEFF4',
        '#0f172a': '#ECEFF4',
        '#1b2742': '#7CA6E8',
        '#6e7484': '#9AA8C2',
        '#64748b': '#9AA8C2',
        '#4b5870': '#B8C4D8',
        '#475569': '#B8C4D8',
        '#d5cfc3': '#3B4B66',
        '#b8b0a2': '#526585',
        '#8e887b': '#7D8FA8',
        '#d63649': '#F05A6D',
        '#c92a3e': '#F05A6D',
        '#2e5e4e': '#4FB28F',
        '#9e7e45': '#E5B869'
    };

    const DARK_HEATMAP_SCALE = [
        [0.0, '#1D3557'],
        [0.25, '#3B6291'],
        [0.5, '#1B263B'],
        [0.75, '#C45363'],
        [1.0, '#F05A6D']
    ];

    function getCurrentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function deepCloneSafe(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) return obj.map(deepCloneSafe);
        if (ArrayBuffer.isView(obj)) return new obj.constructor(obj);
        const out = {};
        for (const k of Object.keys(obj)) {
            out[k] = deepCloneSafe(obj[k]);
        }
        return out;
    }

    function mapColorForDark(val) {
        if (typeof val !== 'string') return val;
        const lower = val.trim().toLowerCase();
        if (DARK_COLOR_MAP[lower]) return DARK_COLOR_MAP[lower];
        return val;
    }

    function transformLayoutForDark(layout) {
        const cloned = deepCloneSafe(layout || {});
        const walk = (node, keyName) => {
            if (!node || typeof node !== 'object') return;
            if (Array.isArray(node)) {
                node.forEach(item => walk(item, keyName));
                return;
            }
            for (const k of Object.keys(node)) {
                const v = node[k];
                if (typeof v === 'string') {
                    if (
                        k === 'paper_bgcolor' ||
                        k === 'plot_bgcolor' ||
                        k === 'bgcolor' ||
                        k === 'gridcolor' ||
                        k === 'zerolinecolor' ||
                        k === 'linecolor' ||
                        k === 'bordercolor' ||
                        k === 'color'
                    ) {
                        if (keyName === 'hoverlabel') {
                            if (k === 'bgcolor') node[k] = '#0D1321';
                            else if (k === 'bordercolor') node[k] = '#3B588A';
                            else if (k === 'color') node[k] = '#ECEFF4';
                        } else {
                            node[k] = mapColorForDark(v);
                        }
                    }
                } else if (v && typeof v === 'object') {
                    walk(v, k);
                }
            }
        };
        walk(cloned, '');
        cloned.paper_bgcolor = '#151E30';
        cloned.plot_bgcolor = '#151E30';
        if (!cloned.font) cloned.font = {};
        cloned.font.color = '#ECEFF4';
        return cloned;
    }

    function transformDataForDark(data) {
        const cloned = deepCloneSafe(data || []);
        if (!Array.isArray(cloned)) return cloned;
        cloned.forEach(trace => {
            if (!trace || typeof trace !== 'object') return;
            if (trace.type === 'heatmap' && Array.isArray(trace.colorscale)) {
                trace.colorscale = DARK_HEATMAP_SCALE;
            }
            if (trace.marker && typeof trace.marker === 'object') {
                if (typeof trace.marker.color === 'string') {
                    trace.marker.color = mapColorForDark(trace.marker.color);
                } else if (Array.isArray(trace.marker.color)) {
                    trace.marker.color = trace.marker.color.map(c =>
                        typeof c === 'string' ? mapColorForDark(c) : c
                    );
                }
                if (trace.marker.line && typeof trace.marker.line.color === 'string') {
                    const lc = trace.marker.line.color.toLowerCase();
                    if (lc === '#ffffff' || lc === '#fff' || lc === '#fdfaf6') {
                        trace.marker.line.color = '#151E30';
                    } else {
                        trace.marker.line.color = mapColorForDark(trace.marker.line.color);
                    }
                }
            }
            if (trace.line && typeof trace.line.color === 'string') {
                trace.line.color = mapColorForDark(trace.line.color);
            }
            if (trace.textfont && typeof trace.textfont.color === 'string') {
                trace.textfont.color = mapColorForDark(trace.textfont.color);
            }
        });
        return cloned;
    }

    // 描画済み Plotly グラフの元データ（ライト用）を保持し、テーマ切替時に再描画
    const trackedPlots = new Map();

    function wrapPlotly() {
        const P = window.Plotly;
        if (!P || P.__themeWrapped) return;
        const origNewPlot = P.newPlot.bind(P);
        const origPurge = typeof P.purge === 'function' ? P.purge.bind(P) : null;

        P.newPlot = function themedNewPlot(elOrId, data, layout, config) {
            const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
            if (el) {
                trackedPlots.set(el, {
                    data: deepCloneSafe(data),
                    layout: deepCloneSafe(layout),
                    config: config ? deepCloneSafe(config) : undefined
                });
            }
            if (getCurrentTheme() === 'dark') {
                return origNewPlot(
                    elOrId,
                    transformDataForDark(data),
                    transformLayoutForDark(layout),
                    config
                );
            }
            return origNewPlot(elOrId, data, layout, config);
        };

        if (origPurge) {
            P.purge = function themedPurge(elOrId) {
                const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
                if (el) trackedPlots.delete(el);
                return origPurge(elOrId);
            };
        }

        P.__origNewPlotForTheme = origNewPlot;
        P.__themeWrapped = true;
    }

    function refreshTrackedPlots() {
        const P = window.Plotly;
        if (!P || typeof P.__origNewPlotForTheme !== 'function') return;
        const isDark = getCurrentTheme() === 'dark';
        trackedPlots.forEach((spec, el) => {
            if (!el || !document.body.contains(el)) {
                trackedPlots.delete(el);
                return;
            }
            try {
                const nextData = isDark ? transformDataForDark(spec.data) : deepCloneSafe(spec.data);
                const nextLayout = isDark ? transformLayoutForDark(spec.layout) : deepCloneSafe(spec.layout);
                P.__origNewPlotForTheme(el, nextData, nextLayout, spec.config);
            } catch (_) {
                // 非表示タブや未ロード時は無視
            }
        });
    }

    function updateThemeMeta(isDark) {
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.setAttribute('content', isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
        }
    }

    function syncRadios(theme) {
        document.querySelectorAll('input[name="site_theme"]').forEach(r => {
            r.checked = (r.value === theme);
        });
    }

    function applyTheme(theme, persist) {
        const normalized = theme === 'dark' ? 'dark' : 'light';
        const isDark = normalized === 'dark';

        if (isDark) {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.body.classList.add('dark-theme');
        } else {
            document.documentElement.removeAttribute('data-theme');
            document.body.classList.remove('dark-theme');
        }

        updateThemeMeta(isDark);
        syncRadios(normalized);

        if (persist) {
            try {
                localStorage.setItem(THEME_KEY, normalized);
            } catch (_) { }
            if (typeof window.trackGaEvent === 'function') {
                window.trackGaEvent('theme_change', { theme: normalized });
            }
        }

        // Plotly グラフがあればリアルタイムに配色を更新
        refreshTrackedPlots();
    }

    // Plotly ラップを即時設定
    wrapPlotly();

    // 保存済みテーマの同期（data-default-theme="dark" なら未保存時は dark、それ以外は light）
    const defaultTheme = document.documentElement.getAttribute('data-default-theme') === 'dark' ? 'dark' : 'light';
    let initialTheme = defaultTheme;
    try {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === 'dark' || saved === 'light') {
            initialTheme = saved;
        }
    } catch (_) { }

    applyTheme(initialTheme, false);

    // ラジオボタンのイベント登録
    document.querySelectorAll('input[name="site_theme"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            applyTheme(e.target.value, true);
        });
    });

    // デバッグ・外部参照用API
    window.W_LEAGUE_THEME = {
        get: getCurrentTheme,
        set: (t) => applyTheme(t, true),
        toggle: () => applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark', true)
    };
})();
