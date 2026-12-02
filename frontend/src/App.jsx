import { useEffect, useLayoutEffect, useRef, useState } from "react";
import TodoItem from "./TodoItem.jsx";
import "./App.css";

async function fetchTodos() {
    const response = await fetch('/todos');
    if (!response.ok) {
        throw new Error(`加载任务失败（HTTP ${response.status}）`);
    }

    const todos = await response.json();
    if (!Array.isArray(todos)) {
        throw new Error('任务接口应返回一个数组');
    }
    return todos;
}

async function createTodo(title, completed = false) {
  const response = await fetch("/todos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, completed }),
  });

  if (!response.ok) {
    throw new Error(`保存失败（HTTP ${response.status}）`);
  }

  return response.json();
}

async function saveTodo(id, title, completed) {
  const response = await fetch(`/todos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, completed }),
  });

  if (!response.ok) {
    throw new Error(`更新失败（HTTP ${response.status}）`);
  }

  return response.json();
}

const filters = [
  { value: "all", label: "全部" },
  { value: "active", label: "未完成" },
  { value: "completed", label: "已完成" },
];

function matchesFilter(todo, filter) {
  return filter === "all" || todo.completed === (filter === "completed");
}

function matchesSearch(title, search) {
  return title.toLowerCase().includes(search.trim().toLowerCase());
}

function getEmptyMessage(hasTodos, hasSearch, filter) {
  if (!hasTodos) return "还没有任务。可以先记下一件要做的事。";
  if (hasSearch) return "没有匹配的任务。试试换个关键词或筛选条件。";
  if (filter === "active") return "没有未完成的任务。";
  return "还没有已完成的任务。";
}

function TodoForm({ onAdd, ready }) {
  const [submitError, setSubmitError] = useState("");
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);
  const submittingRef = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!ready || submittingRef.current) return;
    const title = draft.trim();

    if (!title) {
      setInvalid(true);
      inputRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      await onAdd(title);
    } catch (error) {
      setSubmitError(error.message);
      return;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
    setDraft("");
    setInvalid(false);
    inputRef.current?.focus();
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <label className="field-label" htmlFor="todo-title">新增待办</label>
      <div className="add-form__controls">
        <input
          ref={inputRef}
          id="todo-title"
          className="text-field"
          value={draft}
          readOnly={submitting}
          placeholder="例如：复习 React"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "todo-title-error" : undefined}
          onChange={event => {
            setDraft(event.target.value);
            setInvalid(false);
            setSubmitError("");
          }}
        />
        <button className="button button--primary" type="submit" disabled={!ready || submitting}>
          {submitting ? "保存中…" : "添加任务"}
        </button>
      </div>
      {invalid && <p className="field-error" id="todo-title-error" role="alert">请输入任务标题。</p>}
      {submitError && <p className="field-error" role="alert">{submitError}</p>}
    </form>
  );
}

function TodoList({ todos, emptyMessage, onToggle, onDelete, onRename, onCopy }) {
  if (todos.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map(todo => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onDelete={onDelete}
          onRename={onRename}
          onCopy={onCopy}
        />
      ))}
    </ul>
  );
}

export default function App() {
  const [{ todos, lastDeleted }, setTaskState] = useState({ todos: [], lastDeleted: null });
  const [filter, setFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [loadStatus, setLoadStatus] = useState("loading");

    useEffect(() => {
        let active = true;

        fetchTodos()
            .then(loadedTodos => {
                if (!active) return;
                setTaskState(current => ({ ...current, todos: loadedTodos }));
                setLoadStatus("ready");
            })
            .catch(error => {
                if (!active) return;
                console.error(error);
                setLoadStatus("error");
            });

        return () => {
            active = false;
        };
    }, []);
  const selectedFilterRef = useRef(null);
  const searchRef = useRef(null);
  const undoRef = useRef(null);
  const restoringRef = useRef(false);

  const visibleTodos = todos.filter(todo => matchesFilter(todo, filter) && matchesSearch(todo.title, search));
  const completedCount = todos.filter(todo => todo.completed).length;

  useLayoutEffect(() => {
    if (lastDeleted) undoRef.current?.focus();
  }, [lastDeleted]);

  async function addTodo(title) {
    const newTodo = await createTodo(title);
    setTaskState(current => ({ ...current, todos: [...current.todos, newTodo] }));
    const hiddenByFilter = !matchesFilter(newTodo, filter);
    const hiddenBySearch = !matchesSearch(title, search);
    const steps = [
      hiddenByFilter && "切换到「全部」",
      hiddenBySearch && "清空搜索",
    ].filter(Boolean);
    setNotice(steps.length ? `已添加任务。${steps.join("并")}可查看。` : "");
  }
  async function copyTodo(title) {
    try {
      await addTodo(title);
    } catch (error) {
      setNotice(`无法复制任务：${error.message}`);
    }
  }

    async function toggleTodo(todo) {
        try {
            const updatedTodo = await saveTodo(todo.id, todo.title, !todo.completed);
            if (!matchesFilter(updatedTodo, filter)) {
                selectedFilterRef.current?.focus();
            }

            setTaskState(current => ({
                ...current,
                todos: current.todos.map(item =>
                    item.id === todo.id ? updatedTodo : item
                ),
            }));
            setNotice("");
        } catch (error) {
            setNotice(`无法保存完成状态：${error.message}`);
        }
    }

    async function renameTodo(todo, title) {
        try {
            const updatedTodo = await saveTodo(todo.id, title, todo.completed);
            if (!matchesSearch(title, search)) searchRef.current?.focus();

            setTaskState(current => ({
                ...current,
                todos: current.todos.map(item =>
                    item.id === todo.id ? updatedTodo : item
                ),
            }));
            setNotice("");
            return true;
        } catch (error) {
            setNotice(`无法保存标题：${error.message}`);
            return false;
        }
    }
  async function deleteTodo(id) {
    try {
        const response = await fetch(`/todos/${id}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            throw new Error(`删除失败（HTTP ${response.status}）`);
        }
    } catch (error) {
        setNotice(`无法删除任务：${error.message}`);
        return;
    }
    setNotice("");
    setTaskState(current => {
      const deletedTodo = current.todos.find(todo => todo.id === id);
      if (!deletedTodo) return current;

      return {
        todos: current.todos.filter(todo => todo.id !== id),
        lastDeleted: { todo: deletedTodo },
      };
    });
  }

  async function undoDelete() {
    if (!lastDeleted || restoringRef.current) return;
    restoringRef.current = true;
    const { todo } = lastDeleted;

    try {
      const restoredTodo = await createTodo(todo.title, todo.completed);
      selectedFilterRef.current?.focus();
      setTaskState(current => ({
        todos: [...current.todos, restoredTodo],
        lastDeleted: current.lastDeleted === lastDeleted ? null : current.lastDeleted,
      }));
      setNotice("已恢复任务。");
    } catch (error) {
      setNotice(`无法恢复任务：${error.message}`);
    } finally {
      restoringRef.current = false;
    }
  }

  function changeSearch(value) {
    setSearch(value);
    setNotice("");
  }

  return (
    <main className="todo-page">
      <header className="page-header">
        <h1>我的待办</h1>
        <div className="progress-summary">
          <span className="progress-summary__label">
            已完成 <strong>{completedCount} / {todos.length}</strong>
          </span>
          <progress aria-label="任务完成进度" max={todos.length || 1} value={completedCount} />
        </div>
      </header>

      <div className="todo-panel">
        <TodoForm onAdd={addTodo} ready={loadStatus === "ready"} />

        <section className="task-section" aria-labelledby="task-heading">
          <div className="task-toolbar">
            <h2 id="task-heading">任务</h2>
            <div className="task-filters" role="group" aria-label="按完成状态筛选">
              {filters.map(({ value, label }) => (
                <button
                  key={value}
                  ref={filter === value ? selectedFilterRef : null}
                  className="filter-button"
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => {
                    setFilter(value);
                    setNotice("");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="task-search" role="search">
            <label className="visually-hidden" htmlFor="todo-search">搜索任务标题</label>
            <input
              ref={searchRef}
              className="text-field"
              id="todo-search"
              type="search"
              placeholder="搜索任务标题"
              value={search}
              onChange={event => changeSearch(event.target.value)}
            />
            {search && (
              <button
                className="button button--quiet"
                type="button"
                aria-label="清空搜索"
                onClick={() => {
                  changeSearch("");
                  searchRef.current?.focus();
                }}
              >
                清空
              </button>
            )}
            </div>
          {loadStatus === "loading" ? (
            <p role="status">正在加载任务…</p>
          ) : loadStatus === "error" ? (
            <p role="alert">加载任务失败，请刷新重试。</p>
          ) : (
            <TodoList
              todos={visibleTodos}
              emptyMessage={getEmptyMessage(todos.length > 0, Boolean(search.trim()), filter)}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
              onRename={renameTodo}
              onCopy={copyTodo}
            />
          )}

          <p className="task-notice" role="status">{notice}</p>
          <div className="task-feedback">
            <p role="status">{lastDeleted ? `已删除「${lastDeleted.todo.title}」。` : ""}</p>
            {lastDeleted && (
              <button ref={undoRef} className="button button--quiet" type="button" onClick={undoDelete}>
                撤销删除
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
