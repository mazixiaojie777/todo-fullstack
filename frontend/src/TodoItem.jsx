import { useCallback, useLayoutEffect, useRef, useState } from "react";
import TitleRunner from "./TitleRunner.jsx";

export default function TodoItem({ todo, onToggle, onDelete, onRename, onCopy }) {
  const [editing, setEditing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const editInputRef = useRef(null);
  const editButtonRef = useRef(null);
  const returningToButton = useRef(false);
  const errorId = `edit-error-${todo.id}`;

  useLayoutEffect(() => {
    if (editing) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    } else if (!playing && returningToButton.current) {
      editButtonRef.current?.focus();
      returningToButton.current = false;
    }
  }, [editing, playing]);

  const startEditing = useCallback(() => {
    setPlaying(false);
    setDraft(todo.title);
    setInvalid(false);
    setEditing(true);
  }, [todo.title]);

  function cancelGame() {
    returningToButton.current = true;
    setPlaying(false);
  }

  function finishEditing() {
    returningToButton.current = true;
    setEditing(false);
  }

  async function runAction(action) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      return await action();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function saveTitle(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) {
      setInvalid(true);
      editInputRef.current?.focus();
      return;
    }
    if (await runAction(() => onRename(todo, title))) {
      finishEditing();
    }
  }

  return (
    <li className={todo.completed ? "task-row task-row--completed" : "task-row"}>
      {editing ? (
        <form
          className="task-edit"
          onSubmit={saveTitle}
          onKeyDown={event => {
            if (event.key === "Escape" && !event.nativeEvent.isComposing && !savingRef.current) finishEditing();
          }}
        >
          <div className="task-edit__controls">
            <input
              ref={editInputRef}
              className="text-field"
              aria-label="修改任务标题"
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              value={draft}
              readOnly={saving}
              onChange={event => {
                setDraft(event.target.value);
                setInvalid(false);
              }}
            />
            <div className="task-actions">
              <button className="button button--primary" type="submit" disabled={saving}>保存</button>
              <button className="button button--quiet" type="button" disabled={saving} onClick={finishEditing}>取消</button>
            </div>
          </div>
          {invalid && <p className="field-error" id={errorId} role="alert">请输入任务标题。</p>}
        </form>
      ) : (
        <>
          <label className="task-check">
            <input
              type="checkbox"
              checked={todo.completed}
              disabled={saving}
              onChange={() => runAction(() => onToggle(todo))}
            />
            <span className="task-title">{todo.title}</span>
          </label>
          <div className="task-actions">
            <button
              ref={editButtonRef}
              className="button button--quiet"
              type="button"
              aria-label={`修改任务：${todo.title}`}
              disabled={saving}
              onClick={() => setPlaying(true)}
            >
              修改
            </button>
            <button
              className="button button--delete"
              type="button"
              aria-label={`删除任务：${todo.title}`}
              disabled={saving}
              onClick={() => runAction(() => onDelete(todo.id))}
            >
              删除
            </button>
            <button
              className="button button--quiet"
              type="button"
              aria-label={`复制任务：${todo.title}`}
              disabled={saving}
              onClick={() => runAction(() => onCopy(todo.title))}
            >
              复制
            </button>
          </div>
        </>
      )}
      {playing && <TitleRunner title={todo.title} onFinish={startEditing} onCancel={cancelGame} />}
    </li>
  );
}
