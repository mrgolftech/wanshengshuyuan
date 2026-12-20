from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path
from typing import Any

from PIL import Image

HTML_ROOT = Path(__file__).resolve().parent.parent
PROJECT_ROOT = HTML_ROOT.parent
SOURCE_DIR = PROJECT_ROOT / "source"
DATA_OUT = HTML_ROOT / "src" / "data"
THUMB_OUT = HTML_ROOT / "public" / "covers" / "thumb"
FULL_OUT = HTML_ROOT / "public" / "covers" / "full"

FORBIDDEN_TOKENS = ["万圣书园书单.jpg", "photo_path", ".epub", "C:\\Users"]


def parse_pub_year(date_str: str | None) -> int | None:
    if not date_str:
        return None
    m = re.search(r"(19\d{2}|20\d{2})", str(date_str))
    return int(m.group(1)) if m else None


def parse_cross_check_md(md_path: Path) -> dict[str, dict[str, Any]]:
    if not md_path.is_file():
        return {}
    text = md_path.read_text("utf-8-sig")
    result: dict[str, dict[str, Any]] = {}
    for line in text.splitlines():
        if not re.match(r"^\|\s*\d{3}\s*\|", line):
            continue
        parts = [p.strip() for p in line.strip("|").split("|")]
        if len(parts) < 4:
            continue
        bid, raw_entry, _score_col, note_col = parts[:4]
        links: list[dict[str, str]] = []

        def _replace_link(match: re.Match[str]) -> str:
            label, url = match.group(1).strip(), match.group(2).strip()
            links.append({"label": label, "url": url})
            return label

        plain_note = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", _replace_link, note_col)
        result[bid.zfill(3)] = {
            "entryNote": raw_entry,
            "summary": plain_note,
            "links": links,
        }
    return result


def to_rgb(im: Image.Image) -> Image.Image:
    if im.mode == "RGB":
        return im
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        rgba = im.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[-1])
        return bg
    return im.convert("RGB")


def save_webp_variant(src_img: Image.Image, dest: Path, max_width: int, quality: int) -> tuple[int, int]:
    w, h = src_img.size
    if w > max_width:
        new_h = max(1, round(h * (max_width / w)))
        resized = src_img.resize((max_width, new_h), Image.Resampling.LANCZOS)
    else:
        resized = src_img
    resized.save(dest, format="WEBP", quality=quality, method=4)
    return resized.size


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    for token in FORBIDDEN_TOKENS:
        if token in raw:
            raise ValueError(f"Forbidden token {token!r} leaked into {path.name}")
    path.write_text(raw, encoding="utf-8")


def main() -> None:
    catalog_path = SOURCE_DIR / "catalog.json"
    cross_md_path = SOURCE_DIR / "同期榜单交叉核对.md"

    catalog = json.loads(catalog_path.read_text("utf-8-sig"))
    cross_checks = parse_cross_check_md(cross_md_path)

    THUMB_OUT.mkdir(parents=True, exist_ok=True)
    FULL_OUT.mkdir(parents=True, exist_ok=True)
    DATA_OUT.mkdir(parents=True, exist_ok=True)

    # Collect all recorded months in chronological order
    all_months = sorted({
        o["month"]
        for b in catalog
        for o in b.get("occurrences", [])
    })
    month_index = {m: idx for idx, m in enumerate(all_months)}

    # Map month -> list of raw entries
    month_entries_raw: dict[str, list[dict[str, Any]]] = {m: [] for m in all_months}
    books_out: list[dict[str, Any]] = []

    for b in sorted(catalog, key=lambda x: str(x["id"]).zfill(3)):
        bid = str(b["id"]).zfill(3)
        cover_rel = b.get("cover")
        if not cover_rel:
            raise FileNotFoundError(f"Book {bid} has no cover field")
        src_cover = SOURCE_DIR / cover_rel
        if not src_cover.is_file():
            raise FileNotFoundError(f"Missing cover file for {bid}: {src_cover}")

        with Image.open(src_cover) as im:
            rgb = to_rgb(im)
            save_webp_variant(rgb, THUMB_OUT / f"{bid}.webp", max_width=360, quality=80)
            full_w, full_h = save_webp_variant(rgb, FULL_OUT / f"{bid}.webp", max_width=800, quality=85)

        occurrences = sorted(
            [
                {
                    "month": str(o["month"]),
                    "rank": int(o["rank"]),
                    "transcribedTitle": str(o.get("transcribed_title") or b.get("list_title") or ""),
                }
                for o in b.get("occurrences", [])
            ],
            key=lambda x: x["month"],
        )

        for o in occurrences:
            month_entries_raw[o["month"]].append({
                "rank": o["rank"],
                "bookId": bid,
                "transcribedTitle": o["transcribedTitle"],
            })

        # Compute max consecutive streak across recorded months
        max_streak = 0
        cur_streak = 0
        prev_m_idx: int | None = None
        for o in occurrences:
            m_idx = month_index[o["month"]]
            if prev_m_idx is not None and m_idx == prev_m_idx + 1:
                cur_streak += 1
            else:
                cur_streak = 1
            if cur_streak > max_streak:
                max_streak = cur_streak
            prev_m_idx = m_idx

        ranks = [o["rank"] for o in occurrences]
        title = str(b.get("title") or b.get("list_title") or "").strip()
        list_title = str(b.get("list_title") or title).strip()
        pub_year = parse_pub_year(b.get("date"))

        book_record: dict[str, Any] = {
            "id": bid,
            "title": title,
            "listTitle": list_title,
            "authors": [str(a) for a in (b.get("authors") or []) if a],
            "translators": [str(t) for t in (b.get("translators") or []) if t],
            "publisher": str(b.get("publisher") or "").strip(),
            "date": str(b.get("date") or "").strip(),
            "pubYear": pub_year,
            "isbn": str(b.get("isbn") or "").strip(),
            "pages": int(b["pages"]) if b.get("pages") is not None else None,
            "binding": str(b.get("binding") or "").strip(),
            "series": str(b.get("series") or "").strip(),
            "synopsis": str(b.get("synopsis") or "").strip(),
            "doubanUrl": str(b.get("source_url") or "").strip(),
            "rating": float(b["douban_rating"]) if b.get("douban_rating") is not None else None,
            "ratingCount": int(b["douban_rating_count"]) if b.get("douban_rating_count") is not None else None,
            "ratingStatus": str(b.get("rating_status") or "pending"),
            "ratingCheckedAt": str(b.get("rating_checked_at") or "").strip(),
            "ratingStars": {str(k): float(v) for k, v in (b.get("rating_stars") or {}).items()},
            "coverThumb": f"covers/thumb/{bid}.webp",
            "coverFull": f"covers/full/{bid}.webp",
            "coverWidth": full_w,
            "coverHeight": full_h,
            "coverAspect": round(full_w / full_h, 4) if full_h else 0.7,
            "frequency": len(occurrences),
            "bestRank": min(ranks) if ranks else 99,
            "top3Count": sum(1 for r in ranks if r <= 3),
            "rank1Count": sum(1 for r in ranks if r == 1),
            "firstMonth": occurrences[0]["month"] if occurrences else "",
            "lastMonth": occurrences[-1]["month"] if occurrences else "",
            "maxStreak": max_streak,
            "occurrences": occurrences,
            "aliases": [str(a) for a in (b.get("search_aliases") or []) if a],
            "matchStatus": str(b.get("match_status") or "selected"),
            "review": [str(r) for r in (b.get("review") or []) if r],
            "selectionNote": str(b.get("selection_note") or "").strip(),
            "supplementUrl": str(b.get("supplement_url") or "").strip(),
            "supplementNote": str(b.get("supplement_note") or "").strip(),
            "crossCheck": cross_checks.get(bid),
        }
        books_out.append(book_record)

    # Build months.json with rankDelta, streak, and cumulative appearances
    months_out: list[dict[str, Any]] = []
    seen_books: set[str] = set()
    prev_month_ranks: dict[str, int] = {}
    prev_month_streaks: dict[str, int] = {}
    appearances_so_far: Counter[str] = Counter()

    for idx, ym in enumerate(all_months):
        year_str, mon_str = ym.split("-")
        raw_list = sorted(month_entries_raw[ym], key=lambda x: (x["rank"], x["bookId"]))
        entries_out: list[dict[str, Any]] = []
        cur_ranks: dict[str, int] = {}
        cur_streaks: dict[str, int] = {}

        for item in raw_list:
            bid = item["bookId"]
            rank = item["rank"]
            appearances_so_far[bid] += 1
            cur_ranks[bid] = rank

            if bid in prev_month_ranks:
                prev_rank = prev_month_ranks[bid]
                streak = prev_month_streaks[bid] + 1
                diff = prev_rank - rank  # positive means moved up
                if diff > 0:
                    delta = "up"
                    delta_val = diff
                elif diff < 0:
                    delta = "down"
                    delta_val = abs(diff)
                else:
                    delta = "same"
                    delta_val = 0
                is_first_ever = False
                is_reentry = False
            else:
                prev_rank = None
                streak = 1
                delta = "new"
                delta_val = 0
                is_first_ever = bid not in seen_books
                is_reentry = bid in seen_books

            cur_streaks[bid] = streak
            seen_books.add(bid)
            entries_out.append({
                "rank": rank,
                "bookId": bid,
                "transcribedTitle": item["transcribedTitle"],
                "prevRank": prev_rank,
                "rankDelta": delta,
                "deltaValue": delta_val,
                "isFirstEver": is_first_ever,
                "isReentry": is_reentry,
                "streak": streak,
                "totalAppearancesUpTo": appearances_so_far[bid],
            })

        months_out.append({
            "month": ym,
            "year": int(year_str),
            "monthNum": int(mon_str),
            "prevMonth": all_months[idx - 1] if idx > 0 else None,
            "nextMonth": all_months[idx + 1] if idx + 1 < len(all_months) else None,
            "entries": entries_out,
        })
        prev_month_ranks = cur_ranks
        prev_month_streaks = cur_streaks

    # Build stats.json
    ratings = [b["rating"] for b in books_out if b["rating"] is not None]
    pub_counts = Counter(b["publisher"] for b in books_out if b["publisher"])

    rating_buckets = [
        {"label": "9.0+", "min": 9.0, "max": 10.1, "count": sum(1 for r in ratings if r >= 9.0)},
        {"label": "8.5–8.9", "min": 8.5, "max": 9.0, "count": sum(1 for r in ratings if 8.5 <= r < 9.0)},
        {"label": "8.0–8.4", "min": 8.0, "max": 8.5, "count": sum(1 for r in ratings if 8.0 <= r < 8.5)},
        {"label": "7.5–7.9", "min": 7.5, "max": 8.0, "count": sum(1 for r in ratings if 7.5 <= r < 8.0)},
        {"label": "7.0–7.4", "min": 7.0, "max": 7.5, "count": sum(1 for r in ratings if 7.0 <= r < 7.5)},
        {"label": "<7.0", "min": 0.0, "max": 7.0, "count": sum(1 for r in ratings if r < 7.0)},
    ]

    max_pub_year = max((b["pubYear"] for b in books_out if b["pubYear"] is not None), default=2026)
    single_year_floor = 2023
    pub_year_buckets = [
        {"label": str(y), "count": sum(1 for b in books_out if b["pubYear"] == y)}
        for y in range(max(max_pub_year, single_year_floor), single_year_floor - 1, -1)
    ] + [
        {"label": "2020–2022", "count": sum(1 for b in books_out if b["pubYear"] and 2020 <= b["pubYear"] <= 2022)},
        {"label": "2015–2019", "count": sum(1 for b in books_out if b["pubYear"] and 2015 <= b["pubYear"] <= 2019)},
        {"label": "2014及以前", "count": sum(1 for b in books_out if b["pubYear"] and b["pubYear"] <= 2014)},
    ]

    years_grouped: dict[int, list[str]] = {}
    for ym in all_months:
        y = int(ym.split("-")[0])
        years_grouped.setdefault(y, []).append(ym)

    stats_out = {
        "totalBooks": len(books_out),
        "totalMonths": len(months_out),
        "totalEntries": sum(len(m["entries"]) for m in months_out),
        "monthRange": [all_months[0], all_months[-1]],
        "latestMonth": all_months[-1],
        "ratedCount": len(ratings),
        "avgRating": round(sum(ratings) / len(ratings), 2) if ratings else 0,
        "highRatedCount": sum(1 for r in ratings if r >= 9.0),
        "years": [
            {"year": y, "months": years_grouped[y]}
            for y in sorted(years_grouped.keys(), reverse=True)
        ],
        "topPublishers": [
            {"name": name, "count": count}
            for name, count in pub_counts.most_common(10)
        ],
        "ratingDistribution": rating_buckets,
        "pubYearDistribution": pub_year_buckets,
        "crossCheckIds": sorted(cross_checks.keys()),
    }

    assert len(books_out) > 0, "Catalog produced 0 books"
    assert len(months_out) > 0, "Catalog produced 0 months"
    assert len({b["id"] for b in books_out}) == len(books_out), "Duplicate book IDs detected"
    for m in months_out:
        ranks_in_month = [e["rank"] for e in m["entries"]]
        assert len(m["entries"]) == 20, f"Month {m['month']} has {len(m['entries'])} entries, expected 20"
        assert sorted(ranks_in_month) == list(range(1, 21)), (
            f"Month {m['month']} ranks are not 1..20: {ranks_in_month}"
        )
    expected_entries = len(months_out) * 20
    assert stats_out["totalEntries"] == expected_entries, (
        f"Expected {expected_entries} entries, got {stats_out['totalEntries']}"
    )

    write_json(DATA_OUT / "books.json", books_out)
    write_json(DATA_OUT / "months.json", months_out)
    write_json(DATA_OUT / "stats.json", stats_out)

    thumb_bytes = sum(p.stat().st_size for p in THUMB_OUT.glob("*.webp")) / (1024 * 1024)
    full_bytes = sum(p.stat().st_size for p in FULL_OUT.glob("*.webp")) / (1024 * 1024)
    print(
        f"Prepared {len(books_out)} books, {len(months_out)} months, {stats_out['totalEntries']} entries.\n"
        f"Covers: thumb={thumb_bytes:.2f}MB, full={full_bytes:.2f}MB, total={thumb_bytes + full_bytes:.2f}MB"
    )


if __name__ == "__main__":
    main()
