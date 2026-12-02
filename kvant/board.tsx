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
function Board() {
  const [dragSource, setDragSource] = React.useState<string | null>(null);
  const levels = useSubtaskLevels();
  const nesting = createUnfilteredNesting(tasks);
  const open = (id: string) => send("open", {card: id});
  return (
    <>
      <header className="flex items-center gap-3 p-3">
        <button onClick={() => send("create")}>Добавить задачу</button>
        <button onClick={() => send("start")}>Запустить воркера…</button>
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
                dragSourceStatus={dragSource}
                onDragStart={({ status }) => setDragSource(status)}
                onDragEnd={() => setDragSource(null)}
                onTaskReorder={({ taskId, orderedTaskIds }) => {
                  const card = cards.find(c => c.id === taskId);
                  if (card) send("drop", { card: taskId, source: card.stage, target: s.id, orderedTaskIds });
                }}
              />
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
createRoot(document.getElementById("board")).render(
  <MemoryRouter>
    <Board />
  </MemoryRouter>,
);
