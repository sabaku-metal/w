/**
 * モバイルUX・レイアウト改善コントローラ (js/test-ux.js)
 * 1. アコーディオンメニュー上の「管理人からのメッセージ」ボタンを既存モーダルへ連携
 * 2. HOMEタブなどから選手名をタップして選手詳細へ遷移した際、
 *    #player-profile-card が画面最上部（上23px余白）に来るようスクロール位置を制御
 */
(function initTestUx() {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. アコーディオンメニュー上の「管理人からのメッセージ」ボタン連携
    // -------------------------------------------------------------------------
    const mobileAdminBtn = document.getElementById('open-admin-msg-btn-mobile');
    if (mobileAdminBtn) {
        mobileAdminBtn.addEventListener('click', () => {
            if (typeof window.closeMobileNavAccordion === 'function') {
                window.closeMobileNavAccordion();
            }
            const origBtn = document.getElementById('open-admin-msg-btn');
            if (origBtn) origBtn.click();
        });
    }

    // -------------------------------------------------------------------------
    // 2. 選手名タップ時に #player-profile-card が画面最上部（上23px余白）に来るよう制御
    // -------------------------------------------------------------------------
    const PROFILE_SCROLL_OFFSET_PX = 23;

    function scrollProfileCardToTop() {
        const card = document.getElementById('player-profile-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const currentY = window.pageYOffset || document.documentElement.scrollTop || 0;
        const targetY = Math.max(0, Math.round(currentY + rect.top - PROFILE_SCROLL_OFFSET_PX));
        window.scrollTo(0, targetY);
    }

    if (typeof window.jumpToPlayerDetail === 'function' && !window.jumpToPlayerDetail.__profileTopWrapped) {
        const origJumpToPlayerDetail = window.jumpToPlayerDetail;
        const wrappedJump = function jumpToPlayerDetailWithProfileTop(playerName) {
            // main.js 内の window.scrollTo({ top: 0 }) との競合を防ぐため一時的に抑制
            const origScrollTo = window.scrollTo;
            window.scrollTo = function suppressedScrollTo() { };
            try {
                origJumpToPlayerDetail.call(this, playerName);
            } finally {
                window.scrollTo = origScrollTo;
            }

            // タブ切替・プロフィール描画後のレイアウト確定を待って正確な位置へ即時スクロール
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    scrollProfileCardToTop();
                });
            });
        };
        wrappedJump.__profileTopWrapped = true;
        window.jumpToPlayerDetail = wrappedJump;
    }
})();
