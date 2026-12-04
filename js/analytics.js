// =========================================================================
// Google Analytics 4 (GA4) ローダー＆イベント計測ヘルパー
// 公開前に下の GA_MEASUREMENT_ID を取得した測定ID（例: 'G-ABC123DEF4'）へ変更してください
// ※ file:// や localhost でのローカル確認時は自動除外され、計測データを汚しません
// =========================================================================
(function () {
    const GA_MEASUREMENT_ID = 'G-1X6B57QRSJ';

    const isPlaceholder = !GA_MEASUREMENT_ID || GA_MEASUREMENT_ID === 'G-XXXXXXXXXX';
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    const isLocalHost = !location.hostname
        || location.hostname === 'localhost'
        || location.hostname === '127.0.0.1'
        || location.hostname.endsWith('.local');

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    const enabled = !isPlaceholder && isHttp && !isLocalHost;

    if (enabled) {
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID);
        document.head.appendChild(s);

        window.gtag('js', new Date());
        window.gtag('config', GA_MEASUREMENT_ID, {
            anonymize_ip: true,
            send_page_view: true
        });
    }

    window.trackGaEvent = function (eventName, params) {
        if (!enabled || typeof window.gtag !== 'function') return;
        try {
            window.gtag('event', eventName, params || {});
        } catch (_) { }
    };
})();
