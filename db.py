import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "data.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                start_time TEXT,
                deadline TEXT,
                priority TEXT NOT NULL,
                category TEXT NOT NULL,
                repeat TEXT,
                done INTEGER NOT NULL DEFAULT 0,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # Nhật ký: mỗi ngày một bài (day là khóa chính)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS diary (
                day TEXT PRIMARY KEY,
                content TEXT NOT NULL,
                feedback TEXT,
                updated_at TEXT
            )
        """)
        # Tiến độ luyện nói: mỗi lần đánh dấu là một dòng
        conn.execute("""
            CREATE TABLE IF NOT EXISTS shadow_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                key TEXT NOT NULL,
                day TEXT NOT NULL
            )
        """)
        # Hội thoại với AI: role là "user" hoặc "model"
        conn.execute("""
            CREATE TABLE IF NOT EXISTS chat_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        # Tài liệu tham khảo
        conn.execute("""
            CREATE TABLE IF NOT EXISTS resources (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                url TEXT,
                note TEXT,
                tags TEXT,
                task_id INTEGER,
                file_name TEXT,
                created_at TEXT NOT NULL
            )
        """)
        # Đường tắt đến trang bên ngoài
        conn.execute("""
            CREATE TABLE IF NOT EXISTS shortcuts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                url TEXT NOT NULL,
                task_id INTEGER,
                created_at TEXT NOT NULL
            )
        """)
        # Cột bổ sung cho dữ liệu cũ: ngày hoàn thành, dùng để mở lại việc lặp không có giờ
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(tasks)")}
        if "done_day" not in cols:
            conn.execute("ALTER TABLE tasks ADD COLUMN done_day TEXT")
        # Thẻ từ vựng và ngữ pháp, ôn theo lịch lặp lại (box càng cao, khoảng cách càng dài)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS cards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                topic TEXT,
                front TEXT NOT NULL,
                back TEXT NOT NULL,
                example TEXT,
                box INTEGER NOT NULL DEFAULT 0,
                due TEXT NOT NULL,
                last_review TEXT,
                created_at TEXT NOT NULL
            )
        """)
