from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel, Field

import database


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.init_db()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "ok"}

class TodoCreate(BaseModel):
    title: str
    completed: bool = False

@app.get("/todos")
def list_todos():
    return database.read_todos()

@app.post("/todos", status_code=201)
def create_todo(data: TodoCreate):
    title = data.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="标题不能为空")

    return database.insert_todo(title, data.completed)

@app.get("/todos/{todo_id}")
def get_todo(todo_id: int):
    todo = database.read_todo(todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="任务不存在")
    return todo

class TodoUpdate(TodoCreate):
    completed: bool = Field(...)


@app.put("/todos/{todo_id}")
def update_todo(todo_id: int, data: TodoUpdate):
    title = data.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="标题不能为空")

    todo = database.update_todo(todo_id, title, data.completed)
    if todo is None:
        raise HTTPException(status_code=404, detail="任务不存在")
    return todo

@app.delete("/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int):
    deleted_count = database.delete_todo(todo_id)
    if deleted_count == 0:
        raise HTTPException(status_code=404, detail="任务不存在")
    return Response(status_code=204)
