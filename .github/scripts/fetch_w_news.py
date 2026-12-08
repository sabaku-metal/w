#!/usr/bin/env python3
"""
Wリーグ・女子バスケ・FIBA関連の最新ニュース（Google News RSS）および
Wリーグ公式サイト（https://www.wjbl.org/topics/）の公式トピックスを自動取得し、
WebApp用の軽量JSバンドル (js/news_data.js) を生成するスクリプト。
外部ライブラリ不要（Python標準ライブラリのみ）で動作し、GitHub Actionsでの定期実行に対応。
"""

import json
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape

JST = timezone(timedelta(hours=9))
WJBL_TOPICS_API_URL = (
    "https://api.contents.01core.app/v2/"
    "7d3892a2-c48c-4e94-a92a-373fa3fc78c8/News/search"
)
WJBL_TOPIC_DETAIL_BASE = "https://www.wjbl.org/topics/detail?id="
WJBL_OFFICIAL_CAT_LABEL_TO_SLUG = {
    "プレスリリース": "press",
    "試合・チケット情報": "game",
    "特集": "feature",
    "イベント": "event",
    "ニュース": "news",
}

# 公開RSSフィード一覧（Google News 日本語RSS）
RSS_QUERIES = [
    ("wleague", "Wリーグ バスケットボール"),
    ("wleague", "WJBL OR Wリーグ プレミア OR Wリーグ フューチャー"),
    ("fiba", "女子バスケ 日本代表 OR Akatsuki Japan 女子"),
    ("fiba", "FIBA 女子 バスケットボール 日本"),
    ("women_bball", "女子バスケ 皇后杯 OR 女子バスケットボール"),
]

TEAM_MATCH_CATALOG = [
    ("トヨタ自動車 アンテロープス", ["トヨタ自動車", "アンテロープス"]),
    ("富士通 レッドウェーブ", ["富士通", "レッドウェーブ"]),
    ("デンソー アイリス", ["デンソー", "アイリス"]),
    ("ENEOSサンフラワーズ", ["ENEOS", "ＥＮＥＯＳ", "サンフラワーズ"]),
    ("シャンソン化粧品 シャンソンVマジック", ["シャンソン", "Vマジック", "Ｖマジック"]),
    ("アイシン ウィングス", ["アイシン", "ウィングス"]),
    ("トヨタ紡織 サンシャインラビッツ", ["トヨタ紡織", "サンシャインラビッツ"]),
    ("日立ハイテク クーガーズ", ["日立ハイテク", "クーガーズ"]),
    ("三菱電機 コアラーズ", ["三菱電機", "コアラーズ"]),
    ("東京羽田ヴィッキーズ", ["東京羽田", "ヴィッキーズ"]),
    ("山梨クィーンビーズ", ["山梨クィーンビーズ", "クィーンビーズ"]),
    ("プレステージインターナショナル アランマーレ", ["アランマーレ秋田", "アランマーレ"]),
    ("新潟アルビレックスBBラビッツ", ["BBラビッツ", "ＢＢラビッツ", "新潟アルビレックスBBラビッツ"]),
    ("広島イーグレッツ", ["広島イーグレッツ", "イーグレッツ"]),
    ("SMBC TOKYO SOLUA", ["SMBC", "SOLUA"]),
]

# 女子バスケと無関係なノイズ記事を除外するキーワード
EXCLUDE_KEYWORDS = [
    "Bリーグ", "B1", "B2", "B3", "B.LEAGUE",
    "NBA", "河村勇輝", "八村塁", "渡邊雄太", "富樫勇樹", "比江島慎", "馬場雄大",
    "男子代表", "男子バスケ", "サッカー", "Jリーグ", "プロ野球", "バレーボール",
    "卓球", "ラグビー", "ソフトボール", "ハンドボール", "カーリング",
]

# 関連性が高いと判断する必須系キーワード
RELEVANCE_KEYWORDS = [
    "Wリーグ", "WJBL", "女子バスケ", "女子バスケット", "女子日本", "アカツキジャパン",
    "Akatsuki Japan", "FIBA", "皇后杯", "サンフラワーズ", "レッドウェーブ",
    "アンテロープス", "アイリス", "Vマジック", "ウィングス", "サンシャインラビッツ",
    "クーガーズ", "コアラーズ", "ヴィッキーズ", "クィーンビーズ", "アランマーレ",
    "ラビッツ", "イーグレッツ", "SOLUA", "高田真希", "町田瑠唯", "宮澤夕貴",
    "馬瓜", "林咲希", "渡嘉敷", "赤穂ひまわり", "山本麻衣", "宮崎早織", "本橋菜子",
    "田中こころ", "東藤なな子", "平下愛佳", "オコエ桃仁花", "吉田亜沙美", "薮未奈海",
]


def build_google_news_rss_url(query: str) -> str:
    q = urllib.parse.quote(query)
    return f"https://news.google.com/rss/search?q={q}&hl=ja&gl=JP&ceid=JP:ja"


def fetch_rss_xml(url: str, timeout: int = 15) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; WLeagueAnalyticsBot/1.0)",
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def load_roster_players(base_dir: str):
    """data/w_premire_full_data.json から全選手名リストを読み込む"""
    full_json = os.path.join(base_dir, "data", "w_premire_full_data.json")
    players = []
    if not os.path.exists(full_json):
        return players
    try:
        with open(full_json, encoding="utf-8") as f:
            bundle = json.load(f)
        seen = set()
        for div in ("premier", "future"):
            for p in bundle.get(div, {}).get("players", []):
                name = str(p.get("選手名", "")).strip()
                if not name or name in seen:
                    continue
                seen.add(name)
                compact = re.sub(r"[\s　]+", "", name)
                players.append((name, compact))
    except Exception as e:
        print(f"選手データ読み込み警告: {e}", file=sys.stderr)
    return players


def split_title_and_source(raw_title: str, rss_source: str):
    title = unescape(raw_title or "").strip()
    source = unescape(rss_source or "").strip()
    # Google News のタイトル末尾 " - メディア名" を分離
    if " - " in title:
        parts = title.rsplit(" - ", 1)
        if len(parts[1]) <= 40:
            if not source:
                source = parts[1].strip()
            title = parts[0].strip()
    return title, source or "Webニュース"


def parse_pub_date(pub_date_str: str):
    if not pub_date_str:
        return None
    try:
        dt = parsedate_to_datetime(pub_date_str)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(JST)
    except Exception:
        return None


def detect_teams(title: str):
    matched = []
    for canonical, kws in TEAM_MATCH_CATALOG:
        if any(kw in title for kw in kws):
            matched.append(canonical)
    return matched


def detect_players(title: str, roster_players):
    compact_title = re.sub(r"[\s　]+", "", title)
    matched = []
    for full_name, compact_name in roster_players:
        # 誤検出を避けるため、フルネーム（空白あり／なし）で一致する選手を抽出
        if len(compact_name) >= 3 and (full_name in title or compact_name in compact_title):
            matched.append(full_name)
    return matched[:3]


def classify_category(title: str, default_cat: str, matched_teams, matched_players):
    if any(k in title for k in ("FIBA", "日本代表", "アカツキジャパン", "Akatsuki", "アジアカップ", "ワールドカップ", "W杯", "五輪", "オリンピック", "強化合宿")):
        return "fiba"
    if matched_teams or any(k in title for k in ("Wリーグ", "WJBL", "プレミア", "フューチャー")):
        return "wleague"
    if matched_players:
        return "wleague"
    return default_cat


def is_relevant(title: str, matched_teams, matched_players) -> bool:
    if any(ex in title for ex in EXCLUDE_KEYWORDS):
        # ただし明確に「女子」や「Wリーグ」を含む記事は除外しない
        if not ("Wリーグ" in title or "WJBL" in title or "女子" in title or matched_teams):
            return False
    if matched_teams or matched_players:
        return True
    return any(kw in title for kw in RELEVANCE_KEYWORDS)


def normalize_title_key(title: str) -> str:
    return re.sub(r"[\s　・\-－―【】\[\]「」『』()（）!！?？,、。.]", "", title).lower()


def fetch_json(url: str, timeout: int = 15):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; WLeagueAnalyticsBot/1.0)",
            "Accept": "application/json, */*;q=0.8",
            "Accept-Language": "ja,en-US;q=0.8,en;q=0.6",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def parse_wjbl_datetime(dt_attr: str):
    if not dt_attr:
        return None
    try:
        iso = dt_attr.strip()
        if iso.endswith("Z"):
            iso = iso[:-1] + "+00:00"
        dt = datetime.fromisoformat(iso)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=JST)
        return dt.astimezone(JST)
    except Exception:
        return None


def parse_wjbl_topics_api(data: dict, roster_players, max_items: int = 20):
    items = []
    seen_ids = set()
    for entry in data.get("Contents") or []:
        cid = str(entry.get("ID") or "").strip()
        if not cid or cid in seen_ids:
            continue
        seen_ids.add(cid)

        fv = entry.get("FieldValues") or {}
        title = unescape(str(fv.get("Title") or "")).strip()
        if not title:
            continue

        dt_jst = parse_wjbl_datetime(str(fv.get("Date") or ""))
        if dt_jst is None:
            continue

        raw_cat = fv.get("Category")
        if isinstance(raw_cat, list):
            official_cat_label = str(raw_cat[0] if raw_cat else "").strip()
        else:
            official_cat_label = str(raw_cat or "").strip()
        if not official_cat_label:
            official_cat_label = "ニュース"
        official_cat = WJBL_OFFICIAL_CAT_LABEL_TO_SLUG.get(official_cat_label, "news")

        matched_teams = detect_teams(title)
        matched_players = detect_players(title, roster_players)

        items.append({
            "title": title,
            "url": f"{WJBL_TOPIC_DETAIL_BASE}{urllib.parse.quote(cid)}",
            "source": "Wリーグ公式",
            "published_ts": int(dt_jst.timestamp()),
            "published_at": dt_jst.strftime("%Y/%m/%d %H:%M"),
            "published_short": dt_jst.strftime("%Y.%m.%d"),
            "category": "wjbl_official",
            "official_cat": official_cat,
            "official_cat_label": official_cat_label,
            "teams": matched_teams,
            "players": matched_players,
        })

    items.sort(key=lambda x: x["published_ts"], reverse=True)
    return items[:max_items]


def load_existing_bundle(base_dir: str):
    """一時的な通信エラー時に既存データを保持するためのフォールバック"""
    out_path = os.path.join(base_dir, "js", "news_data.js")
    if not os.path.exists(out_path):
        return {}
    try:
        with open(out_path, encoding="utf-8") as f:
            content = f.read()
        m = re.search(r"window\.__registerWLeagueNews\((.*)\);\s*$", content, re.DOTALL)
        if not m:
            return {}
        return json.loads(m.group(1))
    except Exception:
        return {}


def fetch_wjbl_official_topics(base_dir: str, roster_players, max_items: int = 20):
    params = urllib.parse.urlencode({
        "PerPage": str(max_items),
        "Page": "0",
        "Sort": json.dumps([{"Key": "Date", "Order": "desc"}], separators=(",", ":")),
    })
    url = f"{WJBL_TOPICS_API_URL}?{params}"
    try:
        data = fetch_json(url)
        items = parse_wjbl_topics_api(data, roster_players, max_items=max_items)
        if items:
            return items
        print("Wリーグ公式トピックス取得警告: 記事が0件だったため既存データを維持します", file=sys.stderr)
    except Exception as e:
        print(f"Wリーグ公式トピックス取得警告 ({url}): {e}", file=sys.stderr)
    return load_existing_bundle(base_dir).get("official_items", []) or []


def fetch_all_news(base_dir: str, max_items: int = 30, max_age_days: int = 45, max_official_items: int = 20):
    roster_players = load_roster_players(base_dir)
    now_jst = datetime.now(JST)
    cutoff = now_jst - timedelta(days=max_age_days)

    raw_items = []
    for default_cat, query in RSS_QUERIES:
        url = build_google_news_rss_url(query)
        try:
            xml_bytes = fetch_rss_xml(url)
            root = ET.fromstring(xml_bytes)
        except Exception as e:
            print(f"RSS取得警告 ({query}): {e}", file=sys.stderr)
            continue

        for item_el in root.findall("./channel/item"):
            raw_title = item_el.findtext("title", "")
            link = (item_el.findtext("link", "") or "").strip()
            pub_raw = (item_el.findtext("pubDate", "") or "").strip()
            src_el = item_el.find("source")
            rss_source = src_el.text if (src_el is not None and src_el.text) else ""

            if not raw_title or not link:
                continue

            title, source = split_title_and_source(raw_title, rss_source)
            dt_jst = parse_pub_date(pub_raw)
            if dt_jst is None:
                continue
            if dt_jst < cutoff:
                continue

            matched_teams = detect_teams(title)
            matched_players = detect_players(title, roster_players)
            if not is_relevant(title, matched_teams, matched_players):
                continue

            category = classify_category(title, default_cat, matched_teams, matched_players)
            raw_items.append({
                "title": title,
                "url": link,
                "source": source,
                "published_ts": int(dt_jst.timestamp()),
                "published_at": dt_jst.strftime("%Y/%m/%d %H:%M"),
                "published_short": dt_jst.strftime("%m/%d %H:%M"),
                "category": category,
                "teams": matched_teams,
                "players": matched_players,
            })

    # 新しい順にソートしつつ、同一／類似タイトルを重複排除
    raw_items.sort(key=lambda x: x["published_ts"], reverse=True)
    deduped = []
    seen_urls = set()
    seen_keys = set()
    for it in raw_items:
        t_key = normalize_title_key(it["title"])[:28]
        if it["url"] in seen_urls or t_key in seen_keys:
            continue
        seen_urls.add(it["url"])
        seen_keys.add(t_key)
        deduped.append(it)
        if len(deduped) >= max_items:
            break

    if not deduped:
        existing_items = load_existing_bundle(base_dir).get("items", []) or []
        if existing_items:
            print("RSS取得警告: 記事が0件だったため既存データを維持します", file=sys.stderr)
            deduped = existing_items

    official_items = fetch_wjbl_official_topics(base_dir, roster_players, max_items=max_official_items)

    return {
        "updated_at": now_jst.strftime("%Y/%m/%d %H:%M"),
        "updated_short": now_jst.strftime("%m/%d %H:%M"),
        "items": deduped,
        "official_items": official_items,
    }


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    # .github/scripts/fetch_w_news.py -> リポジトリルートは2階層上
    base_dir = os.path.abspath(os.path.join(script_dir, "..", ".."))
    bundle = fetch_all_news(base_dir)

    out_path = os.path.join(base_dir, "js", "news_data.js")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("// 自動生成ファイル: .github/scripts/fetch_w_news.py により生成\n")
        f.write("window.__registerWLeagueNews(")
        json.dump(bundle, f, ensure_ascii=False, separators=(",", ":"))
        f.write(");\n")

    print(
        f"✔ 最新ニュース取得完了: RSS {len(bundle['items'])}件 / Wリーグ公式 {len(bundle['official_items'])}件 "
        f"-> {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)"
    )
    for it in bundle["items"][:5]:
        print(f"  [RSS][{it['published_short']}][{it['category']}] {it['title']} ({it['source']}) teams={it['teams']} players={it['players']}")
    for it in bundle["official_items"][:5]:
        print(f"  [公式][{it['published_short']}][{it['official_cat_label']}] {it['title']} teams={it['teams']} players={it['players']}")


if __name__ == "__main__":
    main()
