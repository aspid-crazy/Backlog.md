import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { taskRouteOf } from "../src/web/lib/task-links";
import TaskColumn from "../src/web/components/TaskColumn";
import {
  createUnfilteredNesting,
  useSubtaskLevels,
} from "../src/web/lib/task-nesting";
const { boards, board, cards } = JSON.parse(
  document.getElementById("state")!.textContent!,
);
const api = acquireVsCodeApi();
const send = (action, extra = {}) =>
  api.postMessage({ action, board: board.id, ...extra });
const columns = [...board.stages, { id: null, title: "Готово" }];
const tasks = cards.map((c) => ({
  ...c.task,
  id: c.id,
  title: c.title,
  status: columns.find((s) => s.id === c.stage).title,
}));
document.documentElement.classList.toggle(
  "dark",
  document.body.classList.contains("vscode-dark"),
);
function Board() {
  const levels = useSubtaskLevels();
  const nesting = createUnfilteredNesting(tasks);
  const [active, open] = React.useState(null);
  const card = cards.find((c) => c.id === active);
  return (
    <>
      <header className="flex items-center gap-3 p-3">
        <select
          aria-label="Доска"
          value={board.id}
          onChange={(e) => send("select", { board: e.target.value })}
        >
          {boards.map((b) => (
            <option value={b.id} key={b.id}>
              {b.title}
            </option>
          ))}
        </select>
        <button onClick={() => send("create")}>Добавить задачу</button>
      </header>
      <main className="flex gap-4 overflow-x-auto p-3">
        {columns.map((s) => (
          <section key={s.title} className="min-w-72 flex-1">
            {s.id && (
              <button onClick={() => send("configure", { stage: s.id })}>
                Критерии приёмки
              </button>
            )}
            <div
              onClickCapture={(e) => {
                const a = e.target.closest("a");
                if (a) {
                  const id = taskRouteOf(new URL(a.href).pathname)?.taskId;
                  if (id) {
                    e.preventDefault();
                    e.stopPropagation();
                    open(id);
                  }
                }
              }}
            >
              <TaskColumn
                title={s.title}
                tasks={tasks.filter((t) => t.status === s.title)}
                statuses={columns.map((s) => s.title)}
                nesting={nesting}
                subtaskLevels={levels}
                onOpenTask={(t) => open(t.id)}
              />
            </div>
          </section>
        ))}
      </main>
      {card && (
        <aside
          className="fixed right-0 top-0 h-full w-96 overflow-auto p-4 bg-surface border"
          style={{ background: "var(--vscode-editor-background)" }}
        >
          <button onClick={() => open(null)}>Закрыть</button>
          <h2>{card.title}</h2>
          <p>{card.task.description}</p>
          {!card.automation && !card.reviews.length && (
            <button
              onClick={() =>
                send("describe", {
                  card: card.id,
                  previous: card.task.description ?? "",
                })
              }
            >
              Изменить описание
            </button>
          )}
          {card.reviews.map((r, i) => (
            <details key={i}>
              <summary>
                {r.stage} · {r.answer}
              </summary>
              <p>{r.acceptance}</p>
              <pre>{r.evidence}</pre>
            </details>
          ))}
          <p>{card.automation?.error}</p>
          {card.stage && (!card.automation || card.automation.error) && (
            <button onClick={() => send("start", { card: card.id })}>
              Запустить воркера
            </button>
          )}
        </aside>
      )}
    </>
  );
}
createRoot(document.getElementById("board")).render(
  <MemoryRouter>
    <Board />
  </MemoryRouter>,
);
