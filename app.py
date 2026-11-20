from pathlib import Path

from flask import Flask, request, jsonify, send_from_directory
from db import get_conn, init_db

BASE = Path(__file__).parent
DIST = BASE / "dist"

app = Flask(__name__, static_folder=str(DIST), static_url_path="")

PRIORITIES = ["Khẩn", "Cao", "Vừa", "Thấp"]
CATEGORIES = ["học tập", "cá nhân", "nội dung", "sức khỏe", "tài chính"]
REPEATS = [None, "hằng ngày", "hằng tuần"]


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


@app.route("/api/tasks", methods=["GET"])
def list_tasks():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM tasks ORDER BY done, deadline IS NULL, deadline, start_time"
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


@app.route("/api/tasks/<int:task_id>/done", methods=["POST"])
def toggle_done(task_id):
    with get_conn() as conn:
        conn.execute("UPDATE tasks SET done = 1 - done WHERE id = ?", (task_id,))
    return jsonify({"ok": True})


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    with get_conn() as conn:
        conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    return jsonify({"ok": True})


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
