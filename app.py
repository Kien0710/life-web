import json
import re
from datetime import datetime, timedelta
from pathlib import Path

from flask import Flask, Response, jsonify, request, send_from_directory
from db import get_conn, init_db

BASE = Path(__file__).parent
DIST = BASE / "dist"

app = Flask(__name__, static_folder=str(DIST), static_url_path="")
init_db()

PRIORITIES = ["Khẩn", "Cao", "Vừa", "Thấp"]
CATEGORIES = ["học tập", "cá nhân", "nội dung", "sức khỏe", "tài chính"]
REPEATS = [None, "hằng ngày", "hằng tuần"]
DAY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def validate(data):
    if not (data.get("name") or "").strip():
        return "Thiếu tên việc"
    if data.get("priority") not in PRIORITIES:
        return "Mức ưu tiên không hợp lệ"
    if data.get("category") not in CATEGORIES:
        return "Danh mục không hợp lệ"
    if data.get("repeat") not in REPEATS:
        return "Lặp lại không hợp lệ"
    if data.get("category") == "học tập" and not (data.get("deadline") or data.get("start_time")):
        return "Việc học tập phải có hạn chót hoặc giờ làm"
    return None


@app.route("/")
def index():
    if not (DIST / "index.html").exists():
        return "Chưa build giao diện. Chạy: npm run build", 503
    return send_from_directory(DIST, "index.html")


# ===== Việc hôm nay =====

def reopen_repeating(conn):
    """Việc lặp lại không có giờ: sang ngày (hoặc tuần) mới thì hiện lại trong danh sách."""
    today = datetime.now().date()
    conn.execute(
        "UPDATE tasks SET done = 0 WHERE done = 1 AND repeat = 'hằng ngày' AND done_day < ?",
        (today.isoformat(),),
    )
    conn.execute(
        "UPDATE tasks SET done = 0 WHERE done = 1 AND repeat = 'hằng tuần' AND done_day <= ?",
        ((today - timedelta(days=7)).isoformat(),),
    )


@app.route("/api/tasks", methods=["GET"])
def list_tasks():
    with get_conn() as conn:
        reopen_repeating(conn)
        rows = conn.execute(
            "SELECT * FROM tasks ORDER BY done, "
            "CASE priority WHEN 'Khẩn' THEN 0 WHEN 'Cao' THEN 1 WHEN 'Vừa' THEN 2 ELSE 3 END, "
            "deadline IS NULL, deadline, start_time"
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json() or {}
    error = validate(data)
    if error:
        return jsonify({"error": error}), 400
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO tasks (name, start_time, deadline, priority, category, repeat)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                data["name"].strip(),
                data.get("start_time") or None,
                data.get("deadline") or None,
                data["priority"],
                data["category"],
                data.get("repeat") or None,
            ),
        )
    return jsonify({"ok": True}), 201


REPEAT_STEP = {"hằng ngày": timedelta(days=1), "hằng tuần": timedelta(weeks=1)}


def next_occurrence(value, step, now):
    """Dời mốc thời gian theo chu kỳ lặp cho đến khi nằm sau thời điểm hiện tại."""
    if not value:
        return value
    try:
        when = datetime.fromisoformat(value)
    except ValueError:
        return value
    when += step
    while when <= now:
        when += step
    return when.strftime("%Y-%m-%dT%H:%M")


@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}
    error = validate(data)
    if error:
        return jsonify({"error": error}), 400
    with get_conn() as conn:
        cur = conn.execute(
            """UPDATE tasks SET name = ?, start_time = ?, deadline = ?, priority = ?,
               category = ?, repeat = ? WHERE id = ?""",
            (
                data["name"].strip(),
                data.get("start_time") or None,
                data.get("deadline") or None,
                data["priority"],
                data["category"],
                data.get("repeat") or None,
                task_id,
            ),
        )
    if cur.rowcount == 0:
        return jsonify({"error": "Không tìm thấy việc"}), 404
    return jsonify({"ok": True})


@app.route("/api/tasks/<int:task_id>/done", methods=["POST"])
def toggle_done(task_id):
    with get_conn() as conn:
        task = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not task:
            return jsonify({"error": "Không tìm thấy việc"}), 404
        step = REPEAT_STEP.get(task["repeat"])
        # Việc lặp lại có mốc thời gian: hoàn thành thì dời sang lần kế tiếp thay vì ẩn đi
        if step and not task["done"] and (task["start_time"] or task["deadline"]):
            now = datetime.now()
            conn.execute(
                "UPDATE tasks SET start_time = ?, deadline = ? WHERE id = ?",
                (
                    next_occurrence(task["start_time"], step, now),
                    next_occurrence(task["deadline"], step, now),
                    task_id,
                ),
            )
            return jsonify({"ok": True, "rolled": True})
        conn.execute(
            "UPDATE tasks SET done = 1 - done, done_day = ? WHERE id = ?",
            (datetime.now().date().isoformat(), task_id),
        )
    return jsonify({"ok": True, "rolled": False})


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    with get_conn() as conn:
        conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return jsonify({"ok": True})


# ===== Nhật ký tiếng Anh =====

COMMON_MISTAKES = {
    "more better": "better",
    "discuss about": "discuss",
    "depend of": "depend on",
    "i am agree": "I agree",
}


def check_diary(text):
    tips = []
    body = text.strip()

    if len(body.split()) < 20:
        tips.append("Bài còn ngắn, thử viết thêm vài câu về cảm xúc hoặc lý do.")

    if re.search(r"(?<![A-Za-z'])i(?![A-Za-z'])", body):
        tips.append('Viết hoa chữ "I" khi đứng một mình (ví dụ "I went", không phải "i went").')

    for sentence in re.split(r"(?<=[.!?])\s+", body):
        s = sentence.strip()
        if s and s[0].islower():
            tips.append(f'Câu bắt đầu bằng chữ thường: "{s[:40]}..."')

    if body[-1] not in ".!?":
        tips.append("Thiếu dấu kết thúc câu ở cuối bài.")

    repeated = re.search(r"\b(\w+)\s+\1\b", body, re.IGNORECASE)
    if repeated:
        tips.append(f'Lặp từ: "{repeated.group(0)}".')

    lowered = body.lower()
    for wrong, right in COMMON_MISTAKES.items():
        if wrong in lowered:
            tips.append(f'Cụm "{wrong}" nên viết là "{right}".')

    past_hint = re.search(r"\byesterday\b|\blast (week|night|month)\b", body, re.IGNORECASE)
    past_verb = re.search(
        r"\b(\w+ed|was|were|went|did|had|saw|met|took|got|made|ate|bought|came|told|felt|found)\b",
        body,
        re.IGNORECASE,
    )
    if past_hint and not past_verb:
        tips.append("Bài nói về quá khứ nhưng chưa thấy động từ quá khứ (ví dụ: went, saw, was).")

    return tips or ["Bài viết tốt, không phát hiện lỗi cơ bản nào."]


@app.route("/api/diary", methods=["GET"])
def list_diary():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT day, substr(content, 1, 80) AS preview FROM diary ORDER BY day DESC LIMIT 60"
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/diary/<day>", methods=["GET"])
def get_diary(day):
    if not DAY_RE.match(day):
        return jsonify({"error": "Ngày không hợp lệ"}), 400
    with get_conn() as conn:
        row = conn.execute(
            "SELECT day, content, feedback, updated_at FROM diary WHERE day = ?", (day,)
        ).fetchone()
    return jsonify(dict(row) if row else None)


@app.route("/api/diary/<day>", methods=["PUT"])
def save_diary(day):
    if not DAY_RE.match(day):
        return jsonify({"error": "Ngày không hợp lệ"}), 400
    content = ((request.get_json(silent=True) or {}).get("content") or "").strip()
    if not content:
        return jsonify({"error": "Bài nhật ký đang trống"}), 400
    tips = check_diary(content)
    now = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO diary (day, content, feedback, updated_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(day) DO UPDATE SET
                 content = excluded.content,
                 feedback = excluded.feedback,
                 updated_at = excluded.updated_at""",
            (day, content, "\n".join(tips), now),
        )
    return jsonify({"ok": True, "feedback": tips})


# ===== Sao lưu và khôi phục =====
# Bảng phụ được sao lưu nguyên dạng (cột theo đúng tên trong SQLite)
EXTRA_TABLES = {
    "shadow_log": ["key", "day"],
    "chat_log": ["role", "content", "created_at"],
    "resources": ["id", "title", "url", "note", "tags", "task_id", "file_name", "created_at"],
    "shortcuts": ["name", "url", "task_id", "created_at"],
    "cards": ["kind", "topic", "front", "back", "example", "box", "due", "last_review", "created_at"],
}
EXTRA_REQUIRED = {
    "shadow_log": ["key", "day"],
    "chat_log": ["role", "content", "created_at"],
    "resources": ["title", "created_at"],
    "shortcuts": ["name", "url", "created_at"],
    "cards": ["kind", "front", "back", "due", "created_at"],
}


@app.route("/api/export", methods=["GET"])
def export_data():
    with get_conn() as conn:
        payload = {
            "app": "life-web",
            "version": 3,
            "exported_at": datetime.now().isoformat(timespec="seconds"),
            "tasks": [dict(r) for r in conn.execute("SELECT * FROM tasks ORDER BY id")],
            "diary": [dict(r) for r in conn.execute("SELECT * FROM diary ORDER BY day")],
        }
        for table in EXTRA_TABLES:
            payload[table] = [dict(r) for r in conn.execute(f"SELECT * FROM {table} ORDER BY id")]
    filename = f"life-web-backup-{datetime.now():%Y-%m-%d}.json"
    return Response(
        json.dumps(payload, ensure_ascii=False, indent=2),
        mimetype="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.route("/api/import", methods=["POST"])
def import_data():
    payload = request.get_json(silent=True) or {}
    tasks = payload.get("tasks")
    diary = payload.get("diary", [])
    if payload.get("app") != "life-web" or not isinstance(tasks, list) or not isinstance(diary, list):
        return jsonify({"error": "File không đúng định dạng Life Web"}), 400
    for i, t in enumerate(tasks, start=1):
        error = validate(t)
        if error:
            return jsonify({"error": f"Việc thứ {i}: {error}"}), 400
    for i, d in enumerate(diary, start=1):
        if not DAY_RE.match(str(d.get("day", ""))) or not (d.get("content") or "").strip():
            return jsonify({"error": f"Bài nhật ký thứ {i} không hợp lệ"}), 400
    # File cũ (v1, v2) không có các bảng phụ: giữ nguyên dữ liệu hiện có của các bảng đó
    extras = {}
    for table, required in EXTRA_REQUIRED.items():
        rows = payload.get(table)
        if rows is None:
            continue
        if not isinstance(rows, list) or any(
            not isinstance(r, dict) or any(r.get(c) in (None, "") for c in required) for r in rows
        ):
            return jsonify({"error": f"Dữ liệu {table} không hợp lệ"}), 400
        extras[table] = rows
    with get_conn() as conn:
        conn.execute("DELETE FROM tasks")
        conn.execute("DELETE FROM diary")
        conn.executemany(
            """INSERT INTO tasks (id, name, start_time, deadline, priority, category, repeat,
                                  done, done_day, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            [
                (
                    t.get("id") if isinstance(t.get("id"), int) else None,
                    t["name"].strip(),
                    t.get("start_time") or None,
                    t.get("deadline") or None,
                    t["priority"],
                    t["category"],
                    t.get("repeat") or None,
                    1 if t.get("done") else 0,
                    t.get("done_day"),
                    t.get("created_at"),
                )
                for t in tasks
            ],
        )
        conn.executemany(
            "INSERT INTO diary (day, content, feedback, updated_at) VALUES (?, ?, ?, ?)",
            [(d["day"], d["content"], d.get("feedback"), d.get("updated_at")) for d in diary],
        )
        for table, rows in extras.items():
            cols = EXTRA_TABLES[table]
            conn.execute(f"DELETE FROM {table}")
            conn.executemany(
                f"INSERT INTO {table} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})",
                [tuple(r.get(c) for c in cols) for r in rows],
            )
    return jsonify(
        {
            "ok": True,
            "count": len(tasks),
            "diary_count": len(diary),
            "extra": {t: len(r) for t, r in extras.items()},
        }
    )

# ===== Luyện nói (bước 4) =====

@app.route("/api/shadow", methods=["GET"])
def list_shadow():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT key, MAX(day) AS last_day, COUNT(*) AS times FROM shadow_log GROUP BY key"
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/shadow", methods=["POST"])
def log_shadow():
    key = str((request.get_json(silent=True) or {}).get("key") or "").strip()
    if not key or len(key) > 100:
        return jsonify({"error": "Khóa câu luyện không hợp lệ"}), 400
    today = datetime.now().date().isoformat()
    with get_conn() as conn:
        conn.execute("INSERT INTO shadow_log (key, day) VALUES (?, ?)", (key, today))
    return jsonify({"ok": True}), 201

# ===== Chat AI với Gemini (bước 5) =====
import os
import urllib.error
import urllib.request

ENV_PATH = BASE / ".env"
CHAT_SYSTEM_PROMPT = (
    "You are a friendly English tutor for a Vietnamese learner at CEFR A2 level. "
    "Reply in simple English with short sentences. End with one open question to keep the conversation going. "
    "If the learner's last message has grammar mistakes, add a short section starting with 'Correction:' "
    "listing the fixes, with a brief Vietnamese explanation for each. Keep the reply under 80 words."
)


def load_env():
    if not ENV_PATH.exists():
        return
    for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env()


def call_gemini(history):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("Chưa có GEMINI_API_KEY trong file .env")
    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "systemInstruction": {"parts": [{"text": CHAT_SYSTEM_PROMPT}]},
        "contents": [{"role": m["role"], "parts": [{"text": m["content"]}]} for m in history],
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            data = json.loads(res.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "ignore")[:200]
        raise RuntimeError(f"Gemini trả lỗi {e.code}: {detail}")
    except urllib.error.URLError:
        raise RuntimeError("Không kết nối được tới Gemini. Kiểm tra mạng.")
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError):
        raise RuntimeError("Gemini không trả về nội dung. Có thể bị bộ lọc an toàn chặn.")


@app.route("/api/chat", methods=["GET"])
def get_chat():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, role, content, created_at FROM chat_log ORDER BY id DESC LIMIT 40"
        ).fetchall()
    return jsonify([dict(r) for r in reversed(rows)])


@app.route("/api/chat", methods=["POST"])
def send_chat():
    message = str((request.get_json(silent=True) or {}).get("message") or "").strip()
    if not message:
        return jsonify({"error": "Tin nhắn đang trống"}), 400
    if len(message) > 2000:
        return jsonify({"error": "Tin nhắn quá dài (tối đa 2000 ký tự)"}), 400
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT role, content FROM chat_log ORDER BY id DESC LIMIT 12"
        ).fetchall()
    history = [dict(r) for r in reversed(rows)] + [{"role": "user", "content": message}]
    try:
        reply = call_gemini(history)
    except RuntimeError as e:
        return jsonify({"error": str(e)}), 503
    now = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO chat_log (role, content, created_at) VALUES (?, ?, ?)", ("user", message, now)
        )
        conn.execute(
            "INSERT INTO chat_log (role, content, created_at) VALUES (?, ?, ?)", ("model", reply, now)
        )
    return jsonify({"ok": True, "reply": reply}), 201


@app.route("/api/chat", methods=["DELETE"])
def clear_chat():
    with get_conn() as conn:
        conn.execute("DELETE FROM chat_log")
    return jsonify({"ok": True})

# ===== Nghe nhạc (bước 6) =====
MUSIC_DIR = BASE / "music"
app.config["MAX_CONTENT_LENGTH"] = 200 * 1024 * 1024  # tối đa 200 MB mỗi lần tải


def clean_name(filename):
    # Giữ nguyên chữ có dấu tiếng Việt, chỉ bỏ ký tự không hợp lệ trong tên file
    return re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", Path(filename).name).strip(" .")


def safe_music_path(name):
    if not name or name != Path(name).name or Path(name).suffix.lower() != ".m4a":
        return None
    path = MUSIC_DIR / name
    return path if path.is_file() else None


@app.route("/api/music", methods=["GET"])
def list_music():
    MUSIC_DIR.mkdir(exist_ok=True)
    files = sorted(MUSIC_DIR.glob("*.m4a"), key=lambda p: p.name.lower())
    return jsonify(
        [
            {"name": p.name, "title": p.stem, "size_mb": round(p.stat().st_size / 1_000_000, 1)}
            for p in files
        ]
    )


@app.route("/api/music", methods=["POST"])
def upload_music():
    file = request.files.get("file")
    if not file or not file.filename:
        return jsonify({"error": "Chưa chọn file"}), 400
    name = clean_name(file.filename)
    if not name or not name.lower().endswith(".m4a"):
        return jsonify({"error": "Chỉ nhận file .m4a"}), 400
    MUSIC_DIR.mkdir(exist_ok=True)
    target = MUSIC_DIR / name
    stem, i = target.stem, 1
    while target.exists():
        target = MUSIC_DIR / f"{stem}-{i}.m4a"
        i += 1
    file.save(target)
    return jsonify({"ok": True, "name": target.name}), 201


@app.route("/api/music/<name>/file", methods=["GET"])
def music_file(name):
    target = safe_music_path(name)
    if not target:
        return jsonify({"error": "Không tìm thấy bài hát"}), 404
    return send_from_directory(MUSIC_DIR, target.name, mimetype="audio/mp4")


@app.route("/api/music/<name>", methods=["DELETE"])
def delete_music(name):
    target = safe_music_path(name)
    if not target:
        return jsonify({"error": "Không tìm thấy bài hát"}), 404
    target.unlink()
    return jsonify({"ok": True})

# ===== Tài liệu và đường tắt (bước 7) =====
RESOURCE_DIR = BASE / "resources"
ALLOWED_RESOURCE_EXT = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif"}


def valid_url(url):
    return url.startswith("http://") or url.startswith("https://")


def clean_tags(raw):
    parts = {t.strip().lower() for t in (raw or "").split(",") if t.strip()}
    return ",".join(sorted(parts))


def unique_name(folder, name):
    stem, suffix = Path(name).stem, Path(name).suffix
    target, i = folder / name, 1
    while target.exists():
        target = folder / f"{stem}-{i}{suffix}"
        i += 1
    return target.name


@app.route("/api/resources", methods=["GET"])
def list_resources():
    search = (request.args.get("q") or "").strip().lower()
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT r.*, t.name AS task_name FROM resources r "
            "LEFT JOIN tasks t ON t.id = r.task_id ORDER BY r.id DESC"
        ).fetchall()
    items = []
    for r in rows:
        d = dict(r)
        haystack = " ".join([d["title"] or "", d["note"] or "", d["tags"] or ""]).lower()
        if search and search not in haystack:
            continue
        items.append(d)
    return jsonify(items)


@app.route("/api/resources", methods=["POST"])
def add_resource():
    title = (request.form.get("title") or "").strip()
    url = (request.form.get("url") or "").strip()
    note = (request.form.get("note") or "").strip()
    tags = clean_tags(request.form.get("tags"))
    task_id = request.form.get("task_id") or None
    file = request.files.get("file")
    if not title:
        return jsonify({"error": "Thiếu tiêu đề"}), 400
    if url and not valid_url(url):
        return jsonify({"error": "Link phải bắt đầu bằng http:// hoặc https://"}), 400
    file_name = None
    if file and file.filename:
        if Path(file.filename).suffix.lower() not in ALLOWED_RESOURCE_EXT:
            return jsonify({"error": "Chỉ nhận file PDF hoặc ảnh (png, jpg, jpeg, webp, gif)"}), 400
        RESOURCE_DIR.mkdir(exist_ok=True)
        file_name = unique_name(RESOURCE_DIR, clean_name(file.filename))
        file.save(RESOURCE_DIR / file_name)
    if not url and not file_name:
        return jsonify({"error": "Cần có link hoặc file đính kèm"}), 400
    now = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO resources (title, url, note, tags, task_id, file_name, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (title, url or None, note or None, tags or None, task_id, file_name, now),
        )
    return jsonify({"ok": True, "id": cur.lastrowid}), 201


@app.route("/api/resources/<int:rid>/file", methods=["GET"])
def resource_file(rid):
    with get_conn() as conn:
        row = conn.execute("SELECT file_name FROM resources WHERE id = ?", (rid,)).fetchone()
    if not row or not row["file_name"]:
        return jsonify({"error": "Không có file"}), 404
    return send_from_directory(RESOURCE_DIR, row["file_name"])


@app.route("/api/resources/<int:rid>", methods=["DELETE"])
def delete_resource(rid):
    with get_conn() as conn:
        row = conn.execute("SELECT file_name FROM resources WHERE id = ?", (rid,)).fetchone()
        if not row:
            return jsonify({"error": "Không tìm thấy tài liệu"}), 404
        conn.execute("DELETE FROM resources WHERE id = ?", (rid,))
    if row["file_name"]:
        path = RESOURCE_DIR / row["file_name"]
        if path.exists():
            path.unlink()
    return jsonify({"ok": True})


@app.route("/api/shortcuts", methods=["GET"])
def list_shortcuts():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT s.*, t.name AS task_name FROM shortcuts s "
            "LEFT JOIN tasks t ON t.id = s.task_id ORDER BY s.id DESC"
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/shortcuts", methods=["POST"])
def add_shortcut():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    url = (data.get("url") or "").strip()
    task_id = data.get("task_id") or None
    if not name:
        return jsonify({"error": "Thiếu tên đường tắt"}), 400
    if not valid_url(url):
        return jsonify({"error": "Link phải bắt đầu bằng http:// hoặc https://"}), 400
    now = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO shortcuts (name, url, task_id, created_at) VALUES (?, ?, ?, ?)",
            (name, url, task_id, now),
        )
    return jsonify({"ok": True}), 201


@app.route("/api/shortcuts/<int:sid>", methods=["DELETE"])
def delete_shortcut(sid):
    with get_conn() as conn:
        conn.execute("DELETE FROM shortcuts WHERE id = ?", (sid,))
    return jsonify({"ok": True})

# ===== Từ vựng và ngữ pháp, ôn theo lịch lặp lại (bước 8) =====
from decks import DECKS

CARD_KINDS = ["vocab", "grammar"]
# Khoảng cách ôn (ngày) theo box: nhớ thì lên box, quên thì về box 0
REVIEW_DAYS = [1, 2, 4, 7, 15, 30, 60]


@app.route("/api/cards", methods=["GET"])
def list_cards():
    only_due = request.args.get("due") == "1"
    today = datetime.now().date().isoformat()
    sql = "SELECT * FROM cards"
    args = ()
    if only_due:
        sql += " WHERE due <= ?"
        args = (today,)
    sql += " ORDER BY due, id"
    with get_conn() as conn:
        rows = conn.execute(sql, args).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/cards/stats", methods=["GET"])
def card_stats():
    today = datetime.now().date().isoformat()
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM cards").fetchone()[0]
        due = conn.execute("SELECT COUNT(*) FROM cards WHERE due <= ?", (today,)).fetchone()[0]
        learned = conn.execute("SELECT COUNT(*) FROM cards WHERE box >= 3").fetchone()[0]
    return jsonify({"total": total, "due": due, "learned": learned})


def insert_card(conn, kind, topic, front, back, example):
    now = datetime.now()
    conn.execute(
        "INSERT INTO cards (kind, topic, front, back, example, box, due, created_at) "
        "VALUES (?, ?, ?, ?, ?, 0, ?, ?)",
        (kind, topic, front, back, example, now.date().isoformat(), now.isoformat(timespec="seconds")),
    )


@app.route("/api/cards", methods=["POST"])
def add_card():
    data = request.get_json(silent=True) or {}
    kind = data.get("kind")
    front = (data.get("front") or "").strip()
    back = (data.get("back") or "").strip()
    if kind not in CARD_KINDS:
        return jsonify({"error": "Loại thẻ không hợp lệ"}), 400
    if not front or not back:
        return jsonify({"error": "Cần có mặt trước và mặt sau"}), 400
    with get_conn() as conn:
        insert_card(
            conn, kind, (data.get("topic") or "").strip() or None, front, back,
            (data.get("example") or "").strip() or None,
        )
    return jsonify({"ok": True}), 201


@app.route("/api/cards/<int:cid>", methods=["DELETE"])
def delete_card(cid):
    with get_conn() as conn:
        conn.execute("DELETE FROM cards WHERE id = ?", (cid,))
    return jsonify({"ok": True})


@app.route("/api/cards/<int:cid>/review", methods=["POST"])
def review_card(cid):
    result = (request.get_json(silent=True) or {}).get("result")
    if result not in ("good", "again"):
        return jsonify({"error": "Kết quả ôn không hợp lệ"}), 400
    with get_conn() as conn:
        card = conn.execute("SELECT box FROM cards WHERE id = ?", (cid,)).fetchone()
        if not card:
            return jsonify({"error": "Không tìm thấy thẻ"}), 404
        box = min(card["box"] + 1, len(REVIEW_DAYS) - 1) if result == "good" else 0
        today = datetime.now().date()
        due = today + timedelta(days=REVIEW_DAYS[box])
        conn.execute(
            "UPDATE cards SET box = ?, due = ?, last_review = ? WHERE id = ?",
            (box, due.isoformat(), today.isoformat(), cid),
        )
    return jsonify({"ok": True, "box": box, "due": due.isoformat()})


@app.route("/api/decks", methods=["GET"])
def list_decks():
    with get_conn() as conn:
        rows = conn.execute("SELECT topic, COUNT(*) AS n FROM cards GROUP BY topic").fetchall()
    added = {r["topic"]: r["n"] for r in rows}
    return jsonify(
        [{"topic": t, "size": len(c), "added": added.get(t, 0)} for t, c in DECKS.items()]
    )


@app.route("/api/decks/add", methods=["POST"])
def add_deck():
    topic = (request.get_json(silent=True) or {}).get("topic")
    if topic not in DECKS:
        return jsonify({"error": "Không có chủ đề này"}), 404
    with get_conn() as conn:
        existing = {
            r["front"] for r in conn.execute("SELECT front FROM cards WHERE topic = ?", (topic,))
        }
        added = 0
        for kind, front, back, example in DECKS[topic]:
            if front not in existing:
                insert_card(conn, kind, topic, front, back, example)
                added += 1
    return jsonify({"ok": True, "added": added})


if __name__ == "__main__":
    app.run(debug=True, port=5000)