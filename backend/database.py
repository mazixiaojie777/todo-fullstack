import sqlite3
from contextlib import closing
from pathlib import Path

DB_PATH = Path(__file__).with_name("todos.db")


def init_db():
    with closing(sqlite3.connect(DB_PATH)) as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0
                    CHECK (completed IN (0, 1))
            )
        """)
        connection.commit()

def read_todos():
    with closing(sqlite3.connect(DB_PATH)) as connection:
        rows = connection.execute(
            "SELECT id, title, completed FROM todos ORDER BY id"
        ).fetchall()

    return [
        {"id": task_id, "title": title, "completed": bool(completed)}
        for task_id, title, completed in rows
    ]
def insert_todo(title, completed=False):
    with closing(sqlite3.connect(DB_PATH)) as connection:
        cursor = connection.execute(
            "INSERT INTO todos (title, completed) VALUES (?, ?)",
            (title, int(completed)),
        )
        task_id = cursor.lastrowid
        connection.commit()

    return {"id": task_id, "title": title, "completed": completed}
def read_todo(todo_id):
    with closing(sqlite3.connect(DB_PATH)) as connection:
        row = connection.execute(
            "SELECT id, title, completed FROM todos WHERE id = ?",
            (todo_id,),
        ).fetchone()

    if row is None:
        return None

    task_id, title, completed = row
    return {"id": task_id, "title": title, "completed": bool(completed)}
def update_todo(todo_id, title, completed):
    with closing(sqlite3.connect(DB_PATH)) as connection:
        row = connection.execute(
            """
            UPDATE todos
            SET title = ?, completed = ?
            WHERE id = ?
            RETURNING id, title, completed
            """,
            (title, int(completed), todo_id),
        ).fetchone()
        connection.commit()

    if row is None:
        return None

    task_id, title, completed = row
    return {"id": task_id, "title": title, "completed": bool(completed)}
def delete_todo(todo_id):
    with closing(sqlite3.connect(DB_PATH)) as connection:
        cursor = connection.execute(
            "DELETE FROM todos WHERE id = ?",
            (todo_id,),
        )
        connection.commit()
        return cursor.rowcount
if __name__ == "__main__":

    init_db()
