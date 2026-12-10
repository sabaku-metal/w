/* =========================================================================
   今日のバスケ1分ルール（全45問から毎日ランダム3問）
   HOMEティーザー2.5D × モーダル完全2D
   ========================================================================= */
(function () {
    "use strict";

    const DATA_URL = "data/rule45.json";
    const DATA_VERSION = "202612082100";
    const STORAGE_KEY = "w_rule_quiz_daily45_v1";
    const PAUSE_END_MS = 1200;

    // file:// 直開きなどで fetch できない環境向けの最小フォールバック
    const FALLBACK_CASES = [
        {
            id: "charge-lateral",
            category: "接触ファウル",
            title: "ディフェンスが横に動きながらぶつかった！判定は？",
            courtType: "half",
            question: "正面で構えたディフェンスが、ドライブに合わせて横へスライド移動。その途中で胸と胸がドンと接触しました。",
            choices: ["チャージング（オフェンスファウル）", "ブロッキング（ディフェンスファウル）", "ノーコール（試合続行）"],
            answerIndex: 0,
            summary: "ディフェンスが動いていても、正しい位置を取ったあとの「横・後ろ」への移動で、胴体（胸）で受けていればチャージングになります。",
            points: [
                "正しい位置（相手に向き両足が床）を取ったあとなら、横や後ろへの移動はOK。",
                "NGなのは「前へ出る」「腕や腰を出して進路を塞ぐ」動き。",
                "止まっていたかではなく「どちらへ動いて、体のどこで受けたか」を見る。"
            ],
            watchTip: "Wリーグ観戦のコツ：接触した瞬間、ディフェンスの「足が前に出ていないか」と「胸で正面から受けたか」を見ると判定が一発で分かります。",
            durationMs: 2400,
            contact: { x: 224, y: 121, t: 0.88, label: "接触!" },
            keyframes: [
                { t: 0.0, ox: 170, oy: 205, bx: 184, by: 196, dx: 170, dy: 115 },
                { t: 0.45, ox: 224, oy: 176, bx: 238, by: 168, dx: 200, dy: 115 },
                { t: 0.88, ox: 224, oy: 132, bx: 236, by: 126, dx: 224, dy: 115 }
            ],
            annotations: [
                { kind: "ok", text: "横移動ならOK！", x: 148, y: 83 },
                { kind: "warn", text: "胴体で正面受け", x: 242, y: 114 }
            ]
        },
        {
            id: "no-charge-semicircle",
            category: "ゴール下の特例",
            title: "ゴール下の半円ライン上で完璧に止まって受けた！判定は？",
            courtType: "half",
            question: "ディフェンスは早くからゴール下の半円ライン上に両足を止めて待機。空中でレイアップに入ったオフェンスが胸にぶつかりました。",
            choices: ["ノーコール（チャージング対象外）", "チャージング（オフェンスファウル）", "テクニカルファウル"],
            answerIndex: 0,
            summary: "ゴール下の半円（ノーチャージセミサークル）の内側やライン上にディフェンスの片足でも触れている場合、空中のオフェンスとの正常な接触はチャージングになりません。",
            points: [
                "ゴール真下で「ぶつかられ待ち」をする危険な守備を防ぐためのルール。",
                "半円のラインを「少しでも踏んでいたら」内側とみなされる。",
                "※例外：オフェンスが腕で押しのけたり膝を突き出せばオフェンスファウル。"
            ],
            watchTip: "Wリーグ観戦のコツ：ドライブからの激しい衝突がゴール下で起きたら、まずディフェンスの「かかとが半円ラインを踏んでいないか」をチェック！",
            durationMs: 2400,
            contact: { x: 202, y: 74, t: 0.86, label: "接触!" },
            highlight: "semicircle",
            keyframes: [
                { t: 0.0, ox: 280, oy: 175, bx: 292, by: 165, dx: 200, dy: 68, airborne: false },
                { t: 0.45, ox: 236, oy: 122, bx: 246, by: 112, dx: 200, dy: 68, airborne: false },
                { t: 0.55, ox: 224, oy: 108, bx: 230, by: 96, dx: 200, dy: 68, airborne: true },
                { t: 0.86, ox: 204, oy: 82, bx: 208, by: 68, dx: 200, dy: 68, airborne: true }
            ],
            annotations: [
                { kind: "ng", text: "半円ライン上に足あり", x: 236, y: 42 },
                { kind: "warn", text: "空中プレーは対象外", x: 44, y: 96 }
            ]
        },
        {
            id: "eight-second-line",
            category: "バイオレーション",
            title: "ボールはセンターラインを越えた！これって8秒セーフ？アウト？",
            courtType: "full",
            question: "自陣からボールを運ぶポイントガード。8秒ギリギリでボールは敵陣に入りましたが、後ろ足がまだライン手前に残っています。",
            choices: ["セーフ（ボールが越えたので解除）", "ジャンプボールシチュエーション", "アウト（8秒バイオレーション）"],
            answerIndex: 2,
            summary: "ドリブルでセンターラインを越える場合、「ボール」と「ドリブラーの両足」の3点すべてが完全にフロントコートへ入って初めて8秒カウントが解除されます。",
            points: [
                "ボールだけ先に敵陣へ突いても、片足がライン上または自陣に残っていればアウト。",
                "センターライン自体は「バックコート（自陣）の一部」と扱われる。",
                "味方にパスして、フロントコートにいる味方が触れた瞬間に解除される。"
            ],
            watchTip: "Wリーグ観戦のコツ：フルコートプレスで追い詰められた終盤、PGが8秒直前に前方の味方へポンとパスを出すのは「両足を運ぶより早く解除できる」からです。",
            durationMs: 2600,
            contact: { x: 200, y: 130, t: 0.9, label: "ピッ！" },
            highlight: "centerline",
            keyframes: [
                { t: 0.0, ox: 90, oy: 130, bx: 104, by: 138, dx: 145, dy: 130, clock: "6.0秒" },
                { t: 0.45, ox: 148, oy: 130, bx: 162, by: 138, dx: 192, dy: 130, clock: "7.0秒" },
                { t: 0.9, ox: 193, oy: 130, bx: 212, by: 136, dx: 222, dy: 130, clock: "8.0秒!" }
            ],
            annotations: [
                { kind: "ng", text: "足がまだ自陣側（アウト）", x: 44, y: 168 },
                { kind: "warn", text: "ボールだけ越えてもNG", x: 218, y: 80 }
            ]
        }
    ];

    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const MAX_BONUS_SETS_PER_DAY = 2; // 1日のおかわり上限（通常3問 + おかわり2回×3問 = 最大9問/日・最短5日）

    function getTodayDateInfo() {
        const d = new Date();
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const day = d.getDate();
        return {
            dateKey: `${y}${String(m).padStart(2, "0")}${String(day).padStart(2, "0")}`,
            dateLabel: `${m}/${day}`,
            seedBase: y * 10000 + m * 100 + day
        };
    }

    function pickUnsolvedFirstCases(allCases, solvedIds, excludeIds, count, seed, allowSolvedPad) {
        const rand = mulberry32(seed);
        const pool = allCases.slice();
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const solvedSet = new Set(solvedIds || []);
        const excludeSet = new Set(excludeIds || []);
        const unsolved = pool.filter(c => !solvedSet.has(c.id) && !excludeSet.has(c.id));
        const picked = unsolved.slice(0, count);

        if (allowSolvedPad && picked.length < count) {
            const pickedIds = new Set(picked.map(c => c.id));
            const rest = pool.filter(c => !pickedIds.has(c.id) && !excludeSet.has(c.id));
            for (const c of rest) {
                if (picked.length >= count) break;
                picked.push(c);
                pickedIds.add(c.id);
            }
            if (picked.length < count) {
                for (const c of pool) {
                    if (picked.length >= count) break;
                    if (!pickedIds.has(c.id)) {
                        picked.push(c);
                        pickedIds.add(c.id);
                    }
                }
            }
        }
        return picked;
    }

    function escapeXml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function createBoardMarkup(uid) {
        return `
        <svg class="board-2d-svg" viewBox="0 0 400 256" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <pattern id="rq-court-grain-${uid}" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 0 12 H 24" stroke="#E8E0D5" stroke-width="0.6" opacity="0.5" />
                </pattern>
                <radialGradient id="rq-ball-grad-${uid}" cx="36%" cy="32%" r="68%">
                    <stop offset="0%" stop-color="#E58B4E" />
                    <stop offset="55%" stop-color="#CC6932" />
                    <stop offset="100%" stop-color="#9A4118" />
                </radialGradient>
                <clipPath id="rq-ball-clip-${uid}">
                    <circle cx="0" cy="0" r="9.5" />
                </clipPath>
            </defs>

            <rect x="0" y="0" width="400" height="256" fill="#FAF6F0" />
            <rect x="0" y="0" width="400" height="256" fill="url(#rq-court-grain-${uid})" />

            <g data-role="court-half">
                <rect x="20" y="18" width="360" height="222" rx="3" fill="#FDFAF6" stroke="#C4B9AC" stroke-width="1.6" />
                <rect x="140" y="18" width="120" height="128" fill="#EFE9E2" stroke="#C4B9AC" stroke-width="1.4" />
                <circle cx="200" cy="146" r="40" fill="none" stroke="#C4B9AC" stroke-width="1.3" stroke-dasharray="4 4" />
                <path d="M 48 18 L 48 76 A 154 154 0 0 0 352 76 L 352 18" fill="none" stroke="#C4B9AC" stroke-width="1.4" />
                <path d="M 172 42 A 28 28 0 0 0 228 42" fill="none" stroke="#8F8478" stroke-width="2" />
                <line x1="178" y1="30" x2="222" y2="30" stroke="#1B2742" stroke-width="2.8" stroke-linecap="round" />
                <circle cx="200" cy="42" r="6.8" fill="none" stroke="#C86D44" stroke-width="2.2" />
            </g>

            <g data-role="court-full" style="display:none;">
                <rect x="20" y="30" width="360" height="200" rx="3" fill="#FDFAF6" stroke="#C4B9AC" stroke-width="1.6" />
                <rect x="21" y="31" width="179" height="198" fill="#F2ECE4" />
                <line x1="200" y1="30" x2="200" y2="230" stroke="#6E7B91" stroke-width="2" />
                <circle cx="200" cy="130" r="34" fill="none" stroke="#C4B9AC" stroke-width="1.4" />
                <text x="110" y="50" text-anchor="middle" font-family="'Josefin Sans', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.4" fill="#8C97AB">BACKCOURT</text>
                <text x="290" y="50" text-anchor="middle" font-family="'Josefin Sans', sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.4" fill="#8C97AB">FRONTCOURT</text>
            </g>

            <g data-role="trail-layer"></g>
            <g data-role="reveal-layer" style="display:none;"></g>

            <g data-role="player-d" transform="translate(200,120)">
                <circle cx="0" cy="2.2" r="21" fill="rgba(27,39,66,0.13)" />
                <circle cx="0" cy="0" r="21" fill="#FDFAF6" stroke="#1B2742" stroke-width="2.8" />
                <path d="M -8 15.2 L 0 21.2 L 8 15.2" fill="none" stroke="#1B2742" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                <text x="0" y="6.2" text-anchor="middle" font-family="'Josefin Sans', sans-serif" font-size="18" font-weight="700" fill="#1B2742">D</text>
            </g>

            <g data-role="player-o" transform="translate(200,190)">
                <circle data-role="o-shadow" cx="0" cy="2.5" r="21" fill="rgba(27,39,66,0.16)" />
                <g data-role="o-body">
                    <circle cx="0" cy="0" r="21" fill="#1B2742" stroke="#FDFAF6" stroke-width="2.4" />
                    <text x="0" y="6.2" text-anchor="middle" font-family="'Josefin Sans', sans-serif" font-size="18" font-weight="700" fill="#FDFAF6">O</text>
                </g>
            </g>

            <g data-role="ball-group" transform="translate(215,182)">
                <circle data-role="ball-shadow" cx="0" cy="2.6" r="9.5" fill="rgba(27,39,66,0.18)" />
                <g data-role="ball-body">
                    <circle cx="0" cy="0" r="9.5" fill="url(#rq-ball-grad-${uid})" />
                    <g clip-path="url(#rq-ball-clip-${uid})" fill="none" stroke="#3E1C0D" stroke-width="1.15" stroke-linecap="round">
                        <path d="M -0.4 -9.8 Q 1.4 0 -0.4 9.8" />
                        <path d="M -9.8 -0.2 Q 0 1.8 9.8 -0.2" />
                        <path d="M -8.2 -6.8 Q -2.2 0 -8.2 6.8" />
                        <path d="M 8.2 -6.8 Q 2.2 0 8.2 6.8" />
                    </g>
                    <ellipse cx="-3.1" cy="-3.4" rx="2.6" ry="1.5" transform="rotate(-28 -3.1 -3.4)" fill="rgba(255,248,238,0.34)" />
                    <circle cx="0" cy="0" r="9.5" fill="none" stroke="#4D2310" stroke-width="1.2" />
                </g>
            </g>

            <g data-role="contact-burst" style="display:none;">
                <g data-role="contact-origin">
                    <circle class="whistle-ripple-1" cx="0" cy="0" r="14" fill="none" stroke="#D63649" />
                    <circle class="whistle-ripple-2" cx="0" cy="0" r="14" fill="none" stroke="#D63649" />
                    <circle cx="0" cy="0" r="5.5" fill="#D63649" stroke="#FDFAF6" stroke-width="1.5" />
                </g>
                <line data-role="contact-leader" x1="0" y1="0" x2="0" y2="-40" stroke="#1B2742" stroke-width="2" stroke-dasharray="3 3" opacity="0.65" />
                <g data-role="contact-pill" transform="translate(0, -58)">
                    <rect data-role="contact-pill-shadow" x="-58" y="-19" width="116" height="44" rx="22" fill="rgba(21,31,51,0.18)" />
                    <rect data-role="contact-pill-bg" x="-58" y="-22" width="116" height="44" rx="22" fill="#1B2742" stroke="#FDFAF6" stroke-width="2.4" />
                    <text data-role="contact-pill-text" x="0" y="8" text-anchor="middle" font-family="'Zen Kaku Gothic New', sans-serif" font-size="22" font-weight="700" letter-spacing="0.04em" fill="#FDFAF6">ピッ！</text>
                </g>
            </g>

            <g data-role="clock-badge" style="display:none;">
                <rect data-role="clock-rect" x="292" y="198" width="84" height="24" rx="12" fill="#1B2742" />
                <text data-role="clock-text" x="334" y="214" text-anchor="middle" font-family="'Zen Kaku Gothic New', sans-serif" font-size="11" font-weight="700" fill="#FDFAF6">6.0秒</text>
            </g>
        </svg>`;
    }

    function buildRevealSvg(c) {
        let html = "";
        if (c.highlight === "semicircle") {
            html += `<path d="M 172 42 A 28 28 0 0 0 228 42" fill="rgba(214,54,73,0.14)" stroke="#D63649" stroke-width="3.6" />`;
        } else if (c.highlight === "centerline") {
            html += `<line x1="200" y1="30" x2="200" y2="230" stroke="#D63649" stroke-width="3.6" />`;
        } else if (c.highlight === "paint") {
            html += `<rect x="140" y="18" width="120" height="128" fill="rgba(214,54,73,0.11)" stroke="#D63649" stroke-width="2.6" stroke-dasharray="5 3" />`;
        } else if (c.highlight === "sideline") {
            html += `<rect x="20" y="18" width="360" height="222" rx="3" fill="none" stroke="#D63649" stroke-width="3.2" stroke-dasharray="6 4" />`;
        }

        const palette = {
            ok: { bg: "#ECF4F1", stroke: "#2E5E4E", text: "#214A3C" },
            ng: { bg: "#FFF1F2", stroke: "#D63649", text: "#A61E30" },
            warn: { bg: "#FAF5EB", stroke: "#9E7E45", text: "#705626" }
        };
        (c.annotations || []).forEach(ann => {
            const st = palette[ann.kind] || palette.warn;
            const text = ann.text || "";
            const estW = Math.max(88, Math.min(200, text.length * 10.5 + 22));
            const x = Math.max(10, Math.min(400 - estW - 10, ann.x || 100));
            const y = Math.max(10, Math.min(224, ann.y || 80));
            html += `
                <g>
                    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${estW.toFixed(1)}" height="22" rx="11" fill="${st.bg}" stroke="${st.stroke}" stroke-width="1.3" />
                    <text x="${(x + estW / 2).toFixed(1)}" y="${(y + 14.5).toFixed(1)}" text-anchor="middle" font-family="'Zen Kaku Gothic New', sans-serif" font-size="10.2" font-weight="700" fill="${st.text}">${escapeXml(text)}</text>
                </g>`;
        });
        return html;
    }

    function easeInOut(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function sampleCaseFrame(keyframes, progress) {
        if (!keyframes || !keyframes.length) {
            return { ox: 200, oy: 180, bx: 215, by: 170, dx: 200, dy: 120, airborne: false, clock: null };
        }
        if (progress <= keyframes[0].t) return keyframes[0];
        for (let i = 0; i < keyframes.length - 1; i++) {
            const k1 = keyframes[i];
            const k2 = keyframes[i + 1];
            if (progress >= k1.t && progress <= k2.t) {
                const span = k2.t - k1.t || 1;
                const easedT = easeInOut((progress - k1.t) / span);
                return {
                    ox: lerp(k1.ox, k2.ox, easedT),
                    oy: lerp(k1.oy, k2.oy, easedT),
                    bx: lerp(k1.bx, k2.bx, easedT),
                    by: lerp(k1.by, k2.by, easedT),
                    dx: lerp(k1.dx, k2.dx, easedT),
                    dy: lerp(k1.dy, k2.dy, easedT),
                    airborne: Boolean(k1.airborne),
                    clock: k1.clock || null
                };
            }
        }
        return keyframes[keyframes.length - 1];
    }

    function buildTrailSvg(c) {
        const kfs = c.keyframes || [];
        if (kfs.length < 2) return "";
        const oPts = kfs.map(k => `${k.ox},${k.oy}`).join(" L ");
        const dMoved = kfs.some(k => k.dx !== kfs[0].dx || k.dy !== kfs[0].dy);
        const dPts = kfs.map(k => `${k.dx},${k.dy}`).join(" L ");
        let html = `<path d="M ${oPts}" fill="none" stroke="rgba(27,39,66,0.22)" stroke-width="1.8" stroke-dasharray="4 4" stroke-linecap="round" />`;
        if (dMoved) {
            html += `<path d="M ${dPts}" fill="none" stroke="rgba(114,128,153,0.34)" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round" />`;
        }
        return html;
    }

    class Board2DRenderer {
        constructor(hostEl, uid) {
            this.host = hostEl;
            this.host.innerHTML = createBoardMarkup(uid);
            const q = role => this.host.querySelector(`[data-role="${role}"]`);
            this.els = {
                courtHalf: q("court-half"),
                courtFull: q("court-full"),
                trailLayer: q("trail-layer"),
                revealLayer: q("reveal-layer"),
                playerO: q("player-o"),
                oBody: q("o-body"),
                oShadow: q("o-shadow"),
                playerD: q("player-d"),
                ballGroup: q("ball-group"),
                ballBody: q("ball-body"),
                ballShadow: q("ball-shadow"),
                contactBurst: q("contact-burst"),
                contactOrigin: q("contact-origin"),
                contactLeader: q("contact-leader"),
                contactPill: q("contact-pill"),
                contactPillShadow: q("contact-pill-shadow"),
                contactPillBg: q("contact-pill-bg"),
                contactPillText: q("contact-pill-text"),
                clockBadge: q("clock-badge"),
                clockRect: q("clock-rect"),
                clockText: q("clock-text")
            };
        }

        setCase(c, showReveal) {
            this.currentCase = c;
            this.els.courtHalf.style.display = c.courtType === "half" ? "block" : "none";
            this.els.courtFull.style.display = c.courtType === "full" ? "block" : "none";
            this.els.trailLayer.innerHTML = buildTrailSvg(c);
            this.els.revealLayer.innerHTML = buildRevealSvg(c);
            this.els.revealLayer.style.display = showReveal ? "block" : "none";
            this.renderProgress(0);
        }

        setReveal(show) {
            this.els.revealLayer.style.display = show ? "block" : "none";
        }

        renderProgress(progress) {
            const c = this.currentCase;
            if (!c) return;
            const f = sampleCaseFrame(c.keyframes, progress);

            this.els.playerO.setAttribute("transform", `translate(${f.ox.toFixed(1)}, ${f.oy.toFixed(1)})`);
            this.els.playerD.setAttribute("transform", `translate(${f.dx.toFixed(1)}, ${f.dy.toFixed(1)})`);

            let bx = f.bx;
            let by = f.by;
            const vx = bx - f.ox;
            const vy = by - f.oy;
            const dist = Math.hypot(vx, vy);
            const minClearance = 35.5;
            const blendEnd = 42;
            if (dist < blendEnd) {
                const ux = dist > 0.1 ? vx / dist : 0.8;
                const uy = dist > 0.1 ? vy / dist : -0.6;
                const targetDist = dist < 24
                    ? minClearance
                    : lerp(minClearance, dist, (dist - 24) / (blendEnd - 24));
                bx = Math.max(14, Math.min(386, f.ox + ux * targetDist));
                by = Math.max(14, Math.min(242, f.oy + uy * targetDist));
            }
            this.els.ballGroup.setAttribute("transform", `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`);

            if (f.airborne) {
                this.els.oBody.setAttribute("transform", "scale(1.12)");
                this.els.oShadow.setAttribute("r", "24.5");
                this.els.oShadow.setAttribute("cy", "5");
                this.els.oShadow.setAttribute("fill", "rgba(27,39,66,0.10)");
            } else {
                this.els.oBody.setAttribute("transform", "scale(1)");
                this.els.oShadow.setAttribute("r", "21");
                this.els.oShadow.setAttribute("cy", "2.5");
                this.els.oShadow.setAttribute("fill", "rgba(27,39,66,0.16)");
            }

            const contactT = c.contact ? c.contact.t : 0.85;
            const isMoving = progress > 0.02 && progress < contactT;
            const bScale = f.airborne
                ? 1.12
                : (isMoving ? 1 + Math.abs(Math.sin(progress * Math.PI * 6)) * 0.14 : 1);
            this.els.ballBody.setAttribute("transform", `scale(${bScale.toFixed(3)})`);

            if (c.contact && progress >= c.contact.t) {
                const cx = c.contact.x;
                const cy = c.contact.y;
                const label = c.contact.label || "ピッ！";
                const pillW = Math.max(112, label.length * 23 + 38);
                const halfW = pillW / 2;

                const preferBelow = cy < 96;
                const rawPy = preferBelow ? cy + 56 : cy - 56;
                const py = Math.max(30, Math.min(226, rawPy));
                const px = Math.max(halfW + 12, Math.min(400 - halfW - 12, cx));

                this.els.contactOrigin.setAttribute("transform", `translate(${cx}, ${cy})`);
                this.els.contactLeader.setAttribute("x1", cx);
                this.els.contactLeader.setAttribute("y1", cy);
                this.els.contactLeader.setAttribute("x2", px.toFixed(1));
                this.els.contactLeader.setAttribute("y2", py.toFixed(1));

                this.els.contactPill.setAttribute("transform", `translate(${px.toFixed(1)}, ${py.toFixed(1)})`);
                this.els.contactPillShadow.setAttribute("x", (-halfW).toFixed(1));
                this.els.contactPillShadow.setAttribute("width", pillW.toFixed(1));
                this.els.contactPillBg.setAttribute("x", (-halfW).toFixed(1));
                this.els.contactPillBg.setAttribute("width", pillW.toFixed(1));
                this.els.contactPillText.textContent = label;
                this.els.contactBurst.style.display = "block";
            } else {
                this.els.contactBurst.style.display = "none";
            }

            if (f.clock) {
                this.els.clockBadge.style.display = "block";
                this.els.clockText.textContent = f.clock;
                const w = Math.max(72, f.clock.length * 11 + 22);
                const x = 376 - w;
                this.els.clockRect.setAttribute("x", x.toFixed(1));
                this.els.clockRect.setAttribute("width", w.toFixed(1));
                this.els.clockText.setAttribute("x", (x + w / 2).toFixed(1));
                const isAlert = f.clock.includes("!") || f.clock.includes("！");
                this.els.clockRect.setAttribute("fill", isAlert ? "#D63649" : "#1B2742");
            } else {
                this.els.clockBadge.style.display = "none";
            }
        }
    }

    function initRuleQuiz() {
        const teaserSection = document.getElementById("home-rule-teaser");
        const teaserHost = document.getElementById("rq-teaser-board-host");
        const modalHost = document.getElementById("rq-modal-board-host");
        if (!teaserSection || !teaserHost || !modalHost) return;

        let stats = { solved: [] };
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"solved":[]}');
            if (parsed && Array.isArray(parsed.solved)) stats = parsed;
        } catch (_) { }

        let allCases = [];
        let dailyCases = [];
        let dailyDateLabel = "";
        let dailyDateKey = "";
        let currentSetIndex = 0; // 0=通常3問, 1=おかわり1回目, 2=おかわり2回目
        let currentDailyIdx = 0;
        let activeMode = "daily"; // "daily" | "encyclopedia"
        let currentEncIdx = 0;
        let isModalOpen = false;
        let isMasterModalOpen = false;
        let isRewardsInfoOpen = false;
        let previewMasterUnlocked = false;
        let encCategory = "all";
        let encQuery = "";
        let answered = false;
        let wrongCount = 0;
        let isPlaying = true;
        let speed = 1.0;
        let elapsedMs = 0;
        let lastTimestamp = null;

        const teaserBoard = new Board2DRenderer(teaserHost, "teaser");
        const modalBoard = new Board2DRenderer(modalHost, "modal");

        const dom = {
            homePanel: document.getElementById("tab-home"),
            rtMasterBtn: document.getElementById("rq-rt-master-btn"),
            rtRewardsInfoBtn: document.getElementById("rq-rt-rewards-info-btn"),
            rtEncyclopediaBtn: document.getElementById("rq-rt-encyclopedia-btn"),
            rtCatPill: document.getElementById("rq-rt-cat-pill"),
            rtDailyTabs: document.getElementById("rq-rt-daily-tabs"),
            rtTotalProgress: document.getElementById("rq-rt-total-progress"),
            rtCaseTitle: document.getElementById("rq-rt-case-title"),
            rtCaseLead: document.getElementById("rq-rt-case-lead"),
            rtStageTrigger: document.getElementById("rq-rt-stage-trigger"),
            rtOpenBtn: document.getElementById("rq-rt-open-btn"),
            rtNextPreviewBtn: document.getElementById("rq-rt-next-preview-btn"),
            rtBonusBtn: document.getElementById("rq-rt-bonus-btn"),

            backdrop: document.getElementById("rq-modal-backdrop"),
            rmMasterBtn: document.getElementById("rq-rm-master-btn"),
            rmStageBox: document.getElementById("rq-rm-stage-box"),
            rmSolvedBadge: document.getElementById("rq-rm-solved-badge"),
            rmFxLayer: document.getElementById("rq-rm-fx-layer"),
            rmCloseBtn: document.getElementById("rq-rm-close-btn"),
            rmDailyBadge: document.getElementById("rq-rm-daily-badge"),
            rmCatPill: document.getElementById("rq-rm-cat-pill"),
            rmDailyTabs: document.getElementById("rq-rm-daily-tabs"),
            rmTotalProgress: document.getElementById("rq-rm-total-progress"),
            rmCaseTitle: document.getElementById("rq-rm-case-title"),
            rmCaseQuestion: document.getElementById("rq-rm-case-question"),
            rmBtnPlay: document.getElementById("rq-rm-btn-play"),
            rmBtnSlow: document.getElementById("rq-rm-btn-slow"),
            rmBtnReplay: document.getElementById("rq-rm-btn-replay"),
            rmChoices: document.getElementById("rq-rm-choices"),
            rmExplanation: document.getElementById("rq-rm-explanation"),
            rmVerdictTag: document.getElementById("rq-rm-verdict-tag"),
            rmVerdictText: document.getElementById("rq-rm-verdict-text"),
            rmSummary: document.getElementById("rq-rm-summary"),
            rmPoints: document.getElementById("rq-rm-points"),
            rmWatchTip: document.getElementById("rq-rm-watch-tip"),
            rmBonusBtn: document.getElementById("rq-rm-bonus-btn"),
            rmBonusDoneNote: document.getElementById("rq-rm-bonus-done-note"),
            rmBtnNext: document.getElementById("rq-rm-btn-next"),
            rmReportLink: document.getElementById("rq-rm-report-link"),
            rmReportNote: document.getElementById("rq-rm-report-note"),

            celebCanvas: document.getElementById("rq-celebration-canvas"),
            masterBackdrop: document.getElementById("rq-master-backdrop"),
            masterCloseBtn: document.getElementById("rq-master-close-btn"),
            masterShareXBtn: document.getElementById("rq-master-share-x-btn"),
            encReplayFxBtn: document.getElementById("rq-enc-replay-fx-btn"),
            encCatPills: document.getElementById("rq-enc-cat-pills"),
            encSearch: document.getElementById("rq-enc-search"),
            encList: document.getElementById("rq-enc-list"),

            rewardsInfoBackdrop: document.getElementById("rq-rewards-info-backdrop"),
            rewardsInfoCloseBtn: document.getElementById("rq-rewards-info-close-btn"),
            rewardsProgressText: document.getElementById("rq-rewards-progress-text"),
            rewardsProgressRem: document.getElementById("rq-rewards-progress-rem"),
            rewardsProgressBar: document.getElementById("rq-rewards-progress-bar"),
            rewardsOpenMasterBtn: document.getElementById("rq-rewards-open-master-btn"),
            rewardsStartQuizBtn: document.getElementById("rq-rewards-start-quiz-btn")
        };

        function isMastered() {
            return previewMasterUnlocked || (allCases.length > 0 && stats.solved.length >= allCases.length);
        }

        function ensureMasterMeta() {
            let changed = false;
            if (!stats.masteredAt) {
                const now = new Date();
                stats.masteredAt = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getDate()).padStart(2, "0")}`;
                changed = true;
            }
            if (!stats.serialNo) {
                const rand = Math.floor(1000 + Math.random() * 9000);
                stats.serialNo = `WL-RM-2627-${rand}`;
                changed = true;
            }
            if (changed && !previewMasterUnlocked) {
                try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch (_) { }
            }
        }

        function saveStats() {
            if (previewMasterUnlocked) return;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch (_) { }
        }

        function getCurrentModalCase() {
            return activeMode === "encyclopedia" ? allCases[currentEncIdx] : dailyCases[currentDailyIdx];
        }

        function syncMasterBadges() {
            const mastered = isMastered();
            if (dom.rtMasterBtn) dom.rtMasterBtn.hidden = !mastered;
            if (dom.rtEncyclopediaBtn) dom.rtEncyclopediaBtn.hidden = !mastered;
            if (dom.rmMasterBtn) dom.rmMasterBtn.hidden = !mastered;
            teaserSection.classList.toggle("is-mastered", mastered);
            syncBonusControls();
        }

        function getRemainingUnsolvedCount() {
            const solvedSet = new Set(stats.solved || []);
            return allCases.filter(c => !solvedSet.has(c.id)).length;
        }

        function isCurrentSetCleared() {
            if (!dailyCases.length) return false;
            return dailyCases.every(c => stats.solved.includes(c.id));
        }

        function syncBonusControls() {
            const remainingUnsolved = getRemainingUnsolvedCount();
            const setCleared = isCurrentSetCleared();
            const remainingBonus = Math.max(0, MAX_BONUS_SETS_PER_DAY - currentSetIndex);
            const canBonus = !isMastered() && setCleared && remainingUnsolved > 0 && remainingBonus > 0;
            const bonusExhaustedToday = !isMastered() && setCleared && remainingUnsolved > 0 && remainingBonus === 0;
            const nextAddCount = Math.min(3, remainingUnsolved);

            if (dom.rtBonusBtn) {
                dom.rtBonusBtn.hidden = !canBonus;
                if (canBonus) {
                    dom.rtBonusBtn.textContent = `🔥 おかわり+${nextAddCount}問（あと${remainingBonus}回）`;
                }
            }
            if (dom.rmBonusBtn) {
                dom.rmBonusBtn.hidden = !(activeMode === "daily" && canBonus);
                if (canBonus) {
                    dom.rmBonusBtn.textContent = `🔥 おかわり+${nextAddCount}問（あと${remainingBonus}回）`;
                }
            }
            if (dom.rmBonusDoneNote) {
                dom.rmBonusDoneNote.hidden = !(activeMode === "daily" && bonusExhaustedToday);
                if (bonusExhaustedToday) {
                    dom.rmBonusDoneNote.textContent = `✨ 本日の9問クリア！明日また挑戦しよう（残り${remainingUnsolved}問）`;
                }
            }
        }

        function initOrRestoreDailySession() {
            const today = getTodayDateInfo();
            dailyDateKey = today.dateKey;
            dailyDateLabel = today.dateLabel;
            const caseById = new Map(allCases.map(c => [c.id, c]));
            const saved = stats.dailySession;

            if (saved && saved.dateKey === dailyDateKey && Array.isArray(saved.ids) && saved.ids.length > 0) {
                const restored = saved.ids.map(id => caseById.get(id)).filter(Boolean);
                if (restored.length > 0) {
                    currentSetIndex = Math.min(Number(saved.setIndex || 0), MAX_BONUS_SETS_PER_DAY);
                    dailyCases = restored;
                    return;
                }
            }

            currentSetIndex = 0;
            dailyCases = pickUnsolvedFirstCases(allCases, stats.solved, [], 3, today.seedBase, true);
            stats.dailySession = {
                dateKey: dailyDateKey,
                setIndex: 0,
                ids: dailyCases.map(c => c.id)
            };
            saveStats();
        }

        function startBonusSet(openAfter = false) {
            const remainingUnsolved = getRemainingUnsolvedCount();
            if (isMastered() || remainingUnsolved <= 0 || currentSetIndex >= MAX_BONUS_SETS_PER_DAY) return;

            const today = getTodayDateInfo();
            const nextSet = currentSetIndex + 1;
            const prevIds = dailyCases.map(c => c.id);
            const nextCases = pickUnsolvedFirstCases(
                allCases,
                stats.solved,
                prevIds,
                3,
                today.seedBase + nextSet * 97,
                false
            );
            if (!nextCases.length) return;

            currentSetIndex = nextSet;
            dailyCases = nextCases;
            currentDailyIdx = 0;
            stats.dailySession = {
                dateKey: today.dateKey,
                setIndex: currentSetIndex,
                ids: dailyCases.map(c => c.id)
            };
            saveStats();
            syncTeaser();
            if (isModalOpen) {
                activeMode = "daily";
                syncModalCase();
            } else if (openAfter) {
                openModal("daily");
            }
        }

        const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg><span>Pause</span>`;
        const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg><span>Play</span>`;

        function syncPlayButton() {
            dom.rmBtnPlay.innerHTML = isPlaying ? ICON_PAUSE : ICON_PLAY;
        }

        function renderDailyTabs(containerEl, onSelect) {
            containerEl.innerHTML = "";
            dailyCases.forEach((c, idx) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "rt-q-tab"
                    + (idx === currentDailyIdx ? " is-active" : "")
                    + (stats.solved.includes(c.id) ? " is-solved" : "");
                btn.textContent = `Q${idx + 1}`;
                btn.setAttribute("role", "tab");
                btn.setAttribute("aria-selected", idx === currentDailyIdx ? "true" : "false");
                btn.addEventListener("click", () => onSelect(idx));
                containerEl.appendChild(btn);
            });
        }

        function syncTeaser() {
            const c = dailyCases[currentDailyIdx];
            if (!c) return;
            dom.rtCatPill.textContent = c.category;
            const solvedCount = previewMasterUnlocked ? allCases.length : stats.solved.length;
            dom.rtTotalProgress.textContent = `${allCases.length}問中 ${solvedCount}問正解`;
            dom.rtCaseTitle.textContent = c.title;
            dom.rtCaseLead.textContent = c.question;
            syncMasterBadges();
            renderDailyTabs(dom.rtDailyTabs, idx => {
                currentDailyIdx = idx;
                elapsedMs = 0;
                syncTeaser();
            });
            teaserBoard.setCase(c, false);
        }

        function syncModalCase() {
            const c = getCurrentModalCase();
            if (!c) return;
            answered = false;
            wrongCount = 0;
            elapsedMs = 0;
            isPlaying = true;
            syncPlayButton();

            const solvedCount = previewMasterUnlocked ? allCases.length : stats.solved.length;
            if (activeMode === "encyclopedia") {
                dom.rmDailyBadge.textContent = `📖 全45問ルール図鑑  #${String(currentEncIdx + 1).padStart(2, "0")} / ${allCases.length}`;
                dom.rmDailyTabs.innerHTML = `<button type="button" class="rt-q-tab is-active" id="rq-rm-back-enc-btn">← 図鑑一覧に戻る</button>`;
                const backBtn = document.getElementById("rq-rm-back-enc-btn");
                if (backBtn) {
                    backBtn.addEventListener("click", () => {
                        closeModal();
                        openMasterModal("encyclopedia", false);
                    });
                }
                const nextEncNum = ((currentEncIdx + 1) % allCases.length) + 1;
                dom.rmBtnNext.textContent = `図鑑の次のルール（#${String(nextEncNum).padStart(2, "0")}）へ →`;
            } else {
                const setLabel = currentSetIndex === 0 ? `${dailyDateLabel}` : `${dailyDateLabel} おかわり${currentSetIndex}回目`;
                dom.rmDailyBadge.textContent = `${setLabel} の第${currentDailyIdx + 1}問 / 全${dailyCases.length}問`;
                renderDailyTabs(dom.rmDailyTabs, idx => {
                    currentDailyIdx = idx;
                    syncTeaser();
                    syncModalCase();
                });
                const nextNum = ((currentDailyIdx + 1) % dailyCases.length) + 1;
                const alreadySolved = stats.solved.includes(c.id);
                dom.rmBtnNext.textContent = alreadySolved
                    ? "✓ 正解済みなので次へ →"
                    : (currentSetIndex === 0
                        ? `今日の第${nextNum}問へ →`
                        : `おかわり第${nextNum}問へ →`);
            }

            dom.rmCatPill.textContent = c.category;
            dom.rmTotalProgress.textContent = `全${allCases.length}問中 ${solvedCount}問正解`;
            syncMasterBadges();
            if (dom.rmSolvedBadge) {
                dom.rmSolvedBadge.hidden = !(previewMasterUnlocked || stats.solved.includes(c.id));
            }
            dom.rmCaseTitle.textContent = c.title;
            dom.rmCaseQuestion.textContent = c.question;
            dom.rmExplanation.classList.remove("is-show");
            dom.rmStageBox.classList.remove("fx-correct", "fx-wrong");
            dom.rmFxLayer.innerHTML = "";

            modalBoard.setCase(c, false);

            const letters = ["A", "B", "C"];
            dom.rmChoices.innerHTML = "";
            c.choices.forEach((label, idx) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "rm-choice-btn";
                btn.innerHTML = `
                    <span class="rm-choice-idx">${letters[idx]}</span>
                    <span class="rm-choice-label"></span>
                `;
                btn.querySelector(".rm-choice-label").textContent = label;
                btn.addEventListener("click", () => handleAnswer(idx));
                dom.rmChoices.appendChild(btn);
            });
        }

        function playVerdictImpact(isCorrect, isRetry = false) {
            dom.rmStageBox.classList.remove("fx-correct", "fx-wrong");
            dom.rmFxLayer.innerHTML = "";
            void dom.rmStageBox.offsetWidth;
            dom.rmStageBox.classList.add(isCorrect ? "fx-correct" : "fx-wrong");

            const frag = document.createDocumentFragment();

            for (let i = 0; i < 2; i++) {
                const ring = document.createElement("span");
                ring.className = `rm-fx-ring${i === 1 ? " is-second" : ""}${isCorrect ? "" : " is-wrong"}`;
                frag.appendChild(ring);
            }

            const stamp = document.createElement("div");
            stamp.className = `rm-fx-stamp ${isCorrect ? "is-ok" : "is-ng"}`;
            stamp.innerHTML = isCorrect
                ? `<span class="rm-fx-stamp-main">正解！</span><span class="rm-fx-stamp-sub">ナイス判定</span>`
                : isRetry
                    ? `<span class="rm-fx-stamp-main">惜しい！</span><span class="rm-fx-stamp-sub">残り2択から再挑戦！</span>`
                    : `<span class="rm-fx-stamp-main">惜しい！</span><span class="rm-fx-stamp-sub">正解のポイントをチェック</span>`;
            frag.appendChild(stamp);

            if (isCorrect) {
                const palette = ["#2E5E4E", "#9E7E45", "#1B2742", "#D63649", "#D9C39A"];
                const count = 24;
                for (let i = 0; i < count; i++) {
                    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
                    const dist = 70 + Math.random() * 110;
                    const tx = Math.cos(angle) * dist;
                    const ty = Math.sin(angle) * dist * 0.72 - 12;
                    const rot = (Math.random() * 340 - 170).toFixed(0);
                    const piece = document.createElement("span");
                    piece.className = "rm-confetti";
                    piece.style.setProperty("--tx", `${tx.toFixed(1)}px`);
                    piece.style.setProperty("--ty", `${ty.toFixed(1)}px`);
                    piece.style.setProperty("--rot", `${rot}deg`);
                    piece.style.setProperty("--c", palette[i % palette.length]);
                    piece.style.setProperty("--w", `${(5 + Math.random() * 5).toFixed(1)}px`);
                    piece.style.setProperty("--h", `${(3 + Math.random() * 3.5).toFixed(1)}px`);
                    piece.style.setProperty("--r", i % 3 === 0 ? "50%" : "1.5px");
                    piece.style.setProperty("--dur", `${(0.75 + Math.random() * 0.35).toFixed(2)}s`);
                    piece.style.setProperty("--delay", `${(Math.random() * 0.08).toFixed(2)}s`);
                    frag.appendChild(piece);
                }
            }

            dom.rmFxLayer.appendChild(frag);
            setTimeout(() => {
                dom.rmFxLayer.innerHTML = "";
            }, 1350);
        }

        function handleAnswer(selectedIdx) {
            if (answered) return;
            const c = getCurrentModalCase();
            const isCorrect = selectedIdx === c.answerIndex;
            const letters = ["A", "B", "C"];
            const buttons = dom.rmChoices.querySelectorAll(".rm-choice-btn");

            // 1回目の不正解：選んだ選択肢のみ無効化して残り2択で続行
            if (!isCorrect && wrongCount === 0) {
                wrongCount = 1;
                const wrongBtn = buttons[selectedIdx];
                if (wrongBtn) {
                    wrongBtn.disabled = true;
                    wrongBtn.classList.add("is-wrong");
                    const idxEl = wrongBtn.querySelector(".rm-choice-idx");
                    if (idxEl) idxEl.textContent = "✕";
                    const badge = document.createElement("span");
                    badge.className = "rm-choice-badge is-wrong-badge";
                    badge.textContent = "✕ 不正解（残り2択から再挑戦）";
                    wrongBtn.appendChild(badge);
                }
                playVerdictImpact(false, true);
                return;
            }

            answered = true;
            buttons.forEach((btn, idx) => {
                btn.disabled = true;
                const idxEl = btn.querySelector(".rm-choice-idx");
                if (idx === c.answerIndex) {
                    btn.classList.add("is-correct");
                    idxEl.textContent = "✓";
                    const badge = document.createElement("span");
                    badge.className = "rm-choice-badge is-correct-badge";
                    badge.textContent = idx === selectedIdx ? "✓ 正解・あなたの回答" : "✓ 正解";
                    btn.appendChild(badge);
                } else if (idx === selectedIdx && !btn.classList.contains("is-wrong")) {
                    btn.classList.add("is-wrong");
                    idxEl.textContent = "✕";
                    const badge = document.createElement("span");
                    badge.className = "rm-choice-badge is-wrong-badge";
                    badge.textContent = "✕ あなたの回答（不正解）";
                    btn.appendChild(badge);
                } else if (!btn.classList.contains("is-wrong")) {
                    btn.classList.add("is-dimmed");
                }
            });

            let justMastered = false;
            if (isCorrect && !stats.solved.includes(c.id)) {
                stats.solved.push(c.id);
                if (allCases.length > 0 && stats.solved.length >= allCases.length && !stats.celebrated) {
                    stats.celebrated = true;
                    ensureMasterMeta();
                    justMastered = true;
                }
                saveStats();
                syncTeaser();
                const solvedCount = previewMasterUnlocked ? allCases.length : stats.solved.length;
                dom.rmTotalProgress.textContent = `全${allCases.length}問中 ${solvedCount}問正解`;
                if (activeMode === "daily") {
                    renderDailyTabs(dom.rmDailyTabs, idx => {
                        currentDailyIdx = idx;
                        syncTeaser();
                        syncModalCase();
                    });
                }
            }
            if (isCorrect && dom.rmSolvedBadge) {
                dom.rmSolvedBadge.hidden = false;
            }

            playVerdictImpact(isCorrect);
            modalBoard.setReveal(true);

            dom.rmVerdictTag.textContent = isCorrect ? "正解！" : "不正解";
            dom.rmVerdictTag.className = `rm-verdict-tag ${isCorrect ? "ok" : "ng"}`;
            dom.rmVerdictText.textContent = isCorrect
                ? "審判と同じ判定です！"
                : `正解は「${letters[c.answerIndex]}：${c.choices[c.answerIndex]}」`;
            dom.rmVerdictText.className = `rm-verdict-text ${isCorrect ? "ok" : "ng"}`;
            dom.rmSummary.textContent = c.summary;
            dom.rmPoints.innerHTML = "";
            (c.points || []).forEach(p => {
                const li = document.createElement("li");
                li.textContent = p;
                dom.rmPoints.appendChild(li);
            });
            dom.rmWatchTip.textContent = c.watchTip || "";
            dom.rmExplanation.classList.add("is-show");

            if (justMastered) {
                setTimeout(() => {
                    closeModal();
                    openMasterModal("encyclopedia", true);
                }, 1150);
            }
        }

        // ============================================================
        // 45問コンプリート お祝い演出 (Canvasフルスクリーン紙吹雪)
        // ============================================================
        let celebRaf = null;
        function launchMasterCelebrationFx() {
            const canvas = dom.celebCanvas;
            if (!canvas) return;
            if (celebRaf) cancelAnimationFrame(celebRaf);

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const W = window.innerWidth;
            const H = window.innerHeight;
            canvas.width = Math.floor(W * dpr);
            canvas.height = Math.floor(H * dpr);
            canvas.style.width = `${W}px`;
            canvas.style.height = `${H}px`;
            canvas.hidden = false;

            const ctx = canvas.getContext("2d");
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const colors = ["#D63649", "#1B2742", "#9E7E45", "#E7C878", "#2E5E4E", "#F59E0B", "#FFFFFF"];
            const particles = [];

            function addBurst(originX, originY, count, spreadRad, baseAngle, speedMin, speedMax) {
                for (let i = 0; i < count; i++) {
                    const ang = baseAngle + (Math.random() - 0.5) * spreadRad;
                    const spd = speedMin + Math.random() * (speedMax - speedMin);
                    const kind = i % 15 === 0 ? "ball" : (i % 4 === 0 ? "star" : "ribbon");
                    particles.push({
                        x: originX,
                        y: originY,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd,
                        g: 0.22 + Math.random() * 0.14,
                        drag: 0.986,
                        w: kind === "ball" ? 14 : 7 + Math.random() * 7,
                        h: kind === "ball" ? 14 : 4 + Math.random() * 5,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 0.24,
                        tilt: Math.random() * Math.PI * 2,
                        vtilt: 0.08 + Math.random() * 0.12,
                        color: colors[i % colors.length],
                        kind,
                        alpha: 1
                    });
                }
            }

            // 左右下からのキャノン + 上部中央からのシャワー
            addBurst(W * 0.15, H * 0.78, 55, 0.9, -Math.PI * 0.36, 9, 18);
            addBurst(W * 0.85, H * 0.78, 55, 0.9, -Math.PI * 0.64, 9, 18);
            addBurst(W * 0.5, H * 0.18, 45, Math.PI * 1.4, Math.PI * 0.5, 2, 8);

            const startTs = performance.now();
            let wave2Fired = false;

            function frame(now) {
                const elapsed = now - startTs;
                if (!wave2Fired && elapsed > 650) {
                    wave2Fired = true;
                    addBurst(W * 0.3, H * 0.65, 35, 1.1, -Math.PI * 0.45, 8, 15);
                    addBurst(W * 0.7, H * 0.65, 35, 1.1, -Math.PI * 0.55, 8, 15);
                }

                ctx.clearRect(0, 0, W, H);
                let alive = 0;

                for (let i = 0; i < particles.length; i++) {
                    const p = particles[i];
                    p.vx *= p.drag;
                    p.vy = p.vy * p.drag + p.g;
                    p.x += p.vx + Math.sin(p.tilt) * 0.7;
                    p.y += p.vy;
                    p.rot += p.vrot;
                    p.tilt += p.vtilt;

                    if (elapsed > 3200) {
                        p.alpha = Math.max(0, p.alpha - 0.025);
                    }
                    if (p.y < H + 40 && p.alpha > 0.02) {
                        alive++;
                        ctx.save();
                        ctx.globalAlpha = p.alpha;
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot);

                        if (p.kind === "ball") {
                            ctx.beginPath();
                            ctx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
                            ctx.fillStyle = "#E86A2C";
                            ctx.fill();
                            ctx.lineWidth = 1.2;
                            ctx.strokeStyle = "#4A1D08";
                            ctx.stroke();
                            ctx.beginPath();
                            ctx.moveTo(-p.w * 0.5, 0);
                            ctx.lineTo(p.w * 0.5, 0);
                            ctx.moveTo(0, -p.w * 0.5);
                            ctx.lineTo(0, p.w * 0.5);
                            ctx.stroke();
                        } else if (p.kind === "star") {
                            ctx.fillStyle = p.color;
                            ctx.beginPath();
                            for (let s = 0; s < 5; s++) {
                                const a1 = (s * 4 * Math.PI) / 5 - Math.PI / 2;
                                const r = p.w * 0.48;
                                if (s === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
                                else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
                            }
                            ctx.closePath();
                            ctx.fill();
                        } else {
                            ctx.scale(1, Math.cos(p.tilt));
                            ctx.fillStyle = p.color;
                            ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
                        }
                        ctx.restore();
                    }
                }

                if (alive > 0 && elapsed < 5200) {
                    celebRaf = requestAnimationFrame(frame);
                } else {
                    ctx.clearRect(0, 0, W, H);
                    canvas.hidden = true;
                    celebRaf = null;
                }
            }

            celebRaf = requestAnimationFrame(frame);
        }

        // ============================================================
        // 全45問ルール図鑑 (案3)
        // ============================================================
        function syncMasterShareLink() {
            if (!dom.masterShareXBtn) return;
            const tweet = `🏀 W+ | いつもの女子バスケ観戦に、ささやかなワクワクを「今日のバスケ1分ルール」全45問コンプリート達成！\n👑 RULE MASTER 称号＆全45問ルール図鑑をアンロックしました！\n\nhttps://sabaku-metal.github.io/w/\n#Wリーグ #女子バスケ #バスケ1分ルール`;
            dom.masterShareXBtn.href = `https://x.com/intent/tweet?text=${encodeURIComponent(tweet)}`;
        }
        function renderEncyclopedia() {
            if (!dom.encList || !dom.encCatPills) return;
            const cats = ["all"];
            allCases.forEach(c => {
                if (c.category && !cats.includes(c.category)) cats.push(c.category);
            });

            dom.encCatPills.innerHTML = "";
            cats.forEach(cat => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = `rq-enc-cat-btn${encCategory === cat ? " active" : ""}`;
                btn.textContent = cat === "all" ? `すべて (${allCases.length})` : cat;
                btn.addEventListener("click", () => {
                    encCategory = cat;
                    renderEncyclopedia();
                });
                dom.encCatPills.appendChild(btn);
            });

            const q = (encQuery || "").trim().toLowerCase();
            const filtered = allCases
                .map((c, idx) => ({ c, idx }))
                .filter(({ c }) => {
                    if (encCategory !== "all" && c.category !== encCategory) return false;
                    if (!q) return true;
                    const hay = `${c.title} ${c.question} ${c.summary || ""} ${c.category || ""}`.toLowerCase();
                    return hay.includes(q);
                });

            if (filtered.length === 0) {
                dom.encList.innerHTML = `<div class="rq-enc-empty">該当するルールが見つかりませんでした。</div>`;
                return;
            }

            dom.encList.innerHTML = "";
            filtered.forEach(({ c, idx }) => {
                const card = document.createElement("button");
                card.type = "button";
                card.className = "rq-enc-item";
                card.innerHTML = `
                    <div class="rq-enc-item-top">
                        <span class="rq-enc-num">#${String(idx + 1).padStart(2, "0")}</span>
                        <span class="rq-enc-cat"></span>
                        <span class="rq-enc-play-tag">▶ 2D解説</span>
                    </div>
                    <div class="rq-enc-item-title"></div>
                `;
                card.querySelector(".rq-enc-cat").textContent = c.category || "";
                card.querySelector(".rq-enc-item-title").textContent = c.title || "";
                card.addEventListener("click", () => {
                    activeMode = "encyclopedia";
                    currentEncIdx = idx;
                    closeMasterModal();
                    openModal("encyclopedia");
                });
                dom.encList.appendChild(card);
            });
        }

        function switchMasterTab(tabName) {
            document.querySelectorAll(".rq-master-tab").forEach(btn => {
                const active = btn.dataset.masterTab === tabName;
                btn.classList.toggle("active", active);
                btn.setAttribute("aria-selected", active ? "true" : "false");
            });
            ["encyclopedia", "ex"].forEach(name => {
                const pane = document.getElementById(`rq-master-pane-${name}`);
                if (pane) {
                    const active = name === tabName;
                    pane.classList.toggle("active", active);
                    pane.hidden = !active;
                }
            });
            if (tabName === "encyclopedia") {
                renderEncyclopedia();
                syncMasterShareLink();
            }
        }

        function openMasterModal(initialTab = "encyclopedia", withConfetti = false) {
            if (!dom.masterBackdrop) return;
            ensureMasterMeta();
            isMasterModalOpen = true;
            dom.masterBackdrop.hidden = false;
            requestAnimationFrame(() => dom.masterBackdrop.classList.add("is-open"));
            document.body.style.overflow = "hidden";
            switchMasterTab(initialTab);
            if (withConfetti) launchMasterCelebrationFx();
        }

        function closeMasterModal() {
            if (!dom.masterBackdrop) return;
            isMasterModalOpen = false;
            dom.masterBackdrop.classList.remove("is-open");
            if (!isModalOpen && !isRewardsInfoOpen) document.body.style.overflow = "";
            setTimeout(() => {
                if (!isMasterModalOpen) dom.masterBackdrop.hidden = true;
            }, 220);
        }

        function openRewardsInfoModal() {
            if (!dom.rewardsInfoBackdrop) return;
            const total = allCases.length || 45;
            const solvedCount = previewMasterUnlocked ? total : stats.solved.length;
            const rem = Math.max(0, total - solvedCount);
            const pct = Math.min(100, Math.round((solvedCount / total) * 100));

            if (dom.rewardsProgressText) {
                dom.rewardsProgressText.textContent = `現在 ${solvedCount} / ${total}問 クリア（${pct}%）`;
            }
            if (dom.rewardsProgressRem) {
                dom.rewardsProgressRem.textContent = rem === 0 ? "👑 コンプリート達成済み！" : `あと ${rem} 問で達成！`;
            }
            if (dom.rewardsProgressBar) {
                dom.rewardsProgressBar.style.width = `${pct}%`;
            }
            if (dom.rewardsOpenMasterBtn) {
                dom.rewardsOpenMasterBtn.hidden = !isMastered();
            }
            if (dom.rewardsStartQuizBtn) {
                dom.rewardsStartQuizBtn.hidden = isMastered();
            }

            isRewardsInfoOpen = true;
            dom.rewardsInfoBackdrop.hidden = false;
            requestAnimationFrame(() => dom.rewardsInfoBackdrop.classList.add("is-open"));
            document.body.style.overflow = "hidden";
        }

        function closeRewardsInfoModal() {
            if (!dom.rewardsInfoBackdrop) return;
            isRewardsInfoOpen = false;
            dom.rewardsInfoBackdrop.classList.remove("is-open");
            if (!isModalOpen && !isMasterModalOpen) document.body.style.overflow = "";
            setTimeout(() => {
                if (!isRewardsInfoOpen) dom.rewardsInfoBackdrop.hidden = true;
            }, 220);
        }

        function openModal(mode = "daily") {
            activeMode = mode;
            isModalOpen = true;
            syncModalCase();
            dom.backdrop.hidden = false;
            requestAnimationFrame(() => dom.backdrop.classList.add("is-open"));
            document.body.style.overflow = "hidden";
        }

        function closeModal() {
            isModalOpen = false;
            dom.backdrop.classList.remove("is-open");
            if (!isMasterModalOpen) document.body.style.overflow = "";
            setTimeout(() => {
                if (!isModalOpen) dom.backdrop.hidden = true;
            }, 220);
        }

        function tick(ts) {
            if (lastTimestamp === null) lastTimestamp = ts;
            const dt = Math.min(ts - lastTimestamp, 60);
            lastTimestamp = ts;

            const c = isModalOpen ? getCurrentModalCase() : dailyCases[currentDailyIdx];
            const homeVisible = !dom.homePanel || dom.homePanel.classList.contains("active");

            if (c && !document.hidden) {
                const totalCycle = (c.durationMs || 2400) + PAUSE_END_MS;
                if (isModalOpen) {
                    if (isPlaying) {
                        elapsedMs = (elapsedMs + dt * speed) % totalCycle;
                        const progress = Math.min(elapsedMs / (c.durationMs || 2400), 1);
                        modalBoard.renderProgress(progress);
                    }
                } else if (homeVisible && !isMasterModalOpen) {
                    elapsedMs = (elapsedMs + dt * 0.9) % totalCycle;
                    const progress = Math.min(elapsedMs / (c.durationMs || 2400), 1);
                    teaserBoard.renderProgress(progress);
                }
            }

            requestAnimationFrame(tick);
        }

        document.querySelectorAll(".rq-master-tab").forEach(btn => {
            btn.addEventListener("click", () => switchMasterTab(btn.dataset.masterTab || "encyclopedia"));
        });

        if (dom.encReplayFxBtn) {
            dom.encReplayFxBtn.addEventListener("click", () => launchMasterCelebrationFx());
        }
        if (dom.encSearch) {
            dom.encSearch.addEventListener("input", () => {
                encQuery = dom.encSearch.value;
                renderEncyclopedia();
            });
        }

        if (dom.rtRewardsInfoBtn) {
            dom.rtRewardsInfoBtn.addEventListener("click", openRewardsInfoModal);
        }
        if (dom.rewardsInfoCloseBtn) {
            dom.rewardsInfoCloseBtn.addEventListener("click", closeRewardsInfoModal);
        }
        if (dom.rewardsInfoBackdrop) {
            dom.rewardsInfoBackdrop.addEventListener("click", e => {
                if (e.target === dom.rewardsInfoBackdrop) closeRewardsInfoModal();
            });
        }
        if (dom.rewardsOpenMasterBtn) {
            dom.rewardsOpenMasterBtn.addEventListener("click", () => {
                closeRewardsInfoModal();
                openMasterModal("encyclopedia", false);
            });
        }
        if (dom.rewardsStartQuizBtn) {
            dom.rewardsStartQuizBtn.addEventListener("click", () => {
                closeRewardsInfoModal();
                openModal("daily");
            });
        }

        if (dom.rtMasterBtn) {
            dom.rtMasterBtn.addEventListener("click", () => openMasterModal("encyclopedia", false));
        }
        if (dom.rtEncyclopediaBtn) {
            dom.rtEncyclopediaBtn.addEventListener("click", () => openMasterModal("encyclopedia", false));
        }
        if (dom.rmMasterBtn) {
            dom.rmMasterBtn.addEventListener("click", () => {
                closeModal();
                openMasterModal("encyclopedia", false);
            });
        }
        if (dom.masterCloseBtn) {
            dom.masterCloseBtn.addEventListener("click", closeMasterModal);
        }
        if (dom.masterBackdrop) {
            dom.masterBackdrop.addEventListener("click", e => {
                if (e.target === dom.masterBackdrop) closeMasterModal();
            });
        }

        dom.rtStageTrigger.addEventListener("click", () => openModal("daily"));
        dom.rtOpenBtn.addEventListener("click", () => openModal("daily"));
        dom.rtNextPreviewBtn.addEventListener("click", () => {
            currentDailyIdx = (currentDailyIdx + 1) % dailyCases.length;
            elapsedMs = 0;
            syncTeaser();
        });
        if (dom.rtBonusBtn) {
            dom.rtBonusBtn.addEventListener("click", () => startBonusSet(true));
        }
        if (dom.rmBonusBtn) {
            dom.rmBonusBtn.addEventListener("click", () => startBonusSet(false));
        }

        dom.rmCloseBtn.addEventListener("click", closeModal);
        dom.backdrop.addEventListener("click", e => {
            if (e.target === dom.backdrop) closeModal();
        });
        document.addEventListener("keydown", e => {
            if (e.key === "Escape") {
                if (isRewardsInfoOpen) closeRewardsInfoModal();
                else if (isMasterModalOpen) closeMasterModal();
                else if (isModalOpen) closeModal();
            }
        });

        dom.rmBtnPlay.addEventListener("click", () => {
            isPlaying = !isPlaying;
            syncPlayButton();
        });

        dom.rmBtnSlow.addEventListener("click", () => {
            speed = speed === 1.0 ? 0.5 : 1.0;
            dom.rmBtnSlow.classList.toggle("is-active", speed === 0.5);
        });

        dom.rmBtnReplay.addEventListener("click", () => {
            elapsedMs = 0;
            isPlaying = true;
            syncPlayButton();
            modalBoard.renderProgress(0);
        });

        dom.rmBtnNext.addEventListener("click", () => {
            if (activeMode === "encyclopedia") {
                currentEncIdx = (currentEncIdx + 1) % allCases.length;
                syncModalCase();
            } else {
                // 未正解の問題が残っていればそこへ優先ジャンプ
                let nextIdx = (currentDailyIdx + 1) % dailyCases.length;
                for (let offset = 1; offset <= dailyCases.length; offset++) {
                    const cand = (currentDailyIdx + offset) % dailyCases.length;
                    if (!stats.solved.includes(dailyCases[cand].id)) {
                        nextIdx = cand;
                        break;
                    }
                }
                currentDailyIdx = nextIdx;
                syncTeaser();
                syncModalCase();
            }
        });

        // 開発・動作確認用プレビューフック（localStorageを汚さずに45問達成演出を確認）
        window.__previewRuleMaster = function (tabName = "encyclopedia") {
            previewMasterUnlocked = true;
            syncTeaser();
            openMasterModal(tabName, true);
        };

        // 誤り報告ボタン：管理人のXを開く際、該当問題のID・タイトルをクリップボードへ自動コピー
        if (dom.rmReportLink) {
            dom.rmReportLink.addEventListener("click", () => {
                const c = getCurrentModalCase();
                if (!c || !navigator.clipboard) return;
                const memo = `【1分ルール報告】\n問題ID: ${c.id}\nタイトル: ${c.title}\n内容: `;
                navigator.clipboard.writeText(memo).then(() => {
                    if (!dom.rmReportNote) return;
                    const orig = dom.rmReportNote.textContent;
                    dom.rmReportNote.textContent = "問題IDをコピーしました（DMにそのまま貼り付けできます）";
                    setTimeout(() => {
                        dom.rmReportNote.textContent = orig;
                    }, 3000);
                }).catch(() => { });
            });
        }

        fetch(`${DATA_URL}?v=${DATA_VERSION}`, { cache: "default" })
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(data => {
                allCases = Array.isArray(data) && data.length ? data : FALLBACK_CASES;
            })
            .catch(() => {
                allCases = FALLBACK_CASES;
            })
            .finally(() => {
                initOrRestoreDailySession();
                currentDailyIdx = 0;
                teaserSection.hidden = false;
                syncTeaser();
                syncPlayButton();
                requestAnimationFrame(tick);

                try {
                    const params = new URLSearchParams(window.location.search);
                    if (params.get("quiz_preview") === "master") {
                        setTimeout(() => window.__previewRuleMaster("encyclopedia"), 450);
                    }
                } catch (_) { }
            });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initRuleQuiz);
    } else {
        initRuleQuiz();
    }
})();
