import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { taskRouteOf } from "../src/web/lib/task-links";
import TaskColumn from "../src/web/components/TaskColumn";
import {
  createUnfilteredNesting,
  useSubtaskLevels,
} from "../src/web/lib/task-nesting";
const { board, cards, roles } = JSON.parse(
  document.getElementById("state")!.textContent!,
);
const api = acquireVsCodeApi();
const send = (action, extra = {}) =>
  api.postMessage({ action, board: board.id, ...extra });
const columns = [...board.stages, { id: null, title: "Готово" }];
const closedCount = (kind: string) => cards.filter((c) => c.closed === kind).length;
// A card leaves the columns when it is cancelled from the first column or archived from «Готово».
const tasks = cards.filter((c) => !c.closed).map((c) => ({
  ...c.task,
  id: c.id,
  title: c.title,
  kvantWorking: !!(c.automation && ((c.stage && !c.automation.error) || c.flow?.maintenance.some(job => !job.compactAt && !job.error))),
  kvantChat: Object.keys(c.flow?.sessions ?? {}).length > 0,
  kvantClose: c.stage === null ? "archived" : c.stage === board.stages[0]?.id ? "cancelled" : undefined,
  status: columns.find((s) => s.id === c.stage).title,
}));
function Board() {
  const [adding, setAdding] = React.useState<"createBoard" | "addStage" | null>(null);
  const [dragSource, setDragSource] = React.useState<string | null>(null);
  const levels = useSubtaskLevels();
  const nesting = createUnfilteredNesting(tasks);
  const open = (id: string) => send("open", {card: id});
  return (
    <div className="flex h-screen flex-col">
      <header className="flex shrink-0 items-center gap-3 p-3">
        <button onClick={() => setAdding("createBoard")}>Добавить доску</button>
        <button onClick={() => setAdding("addStage")}>Добавить колонку</button>
        <button onClick={() => send("create")}>Добавить задачу</button>
        <button onClick={() => send("start")}>Запустить воркера…</button>
      </header>
      {adding && <form key={adding} className="flex shrink-0 items-center gap-3 p-3" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        send(adding, Object.fromEntries(data));
        setAdding(null);
      }}>
        {adding === "createBoard" && <label>Название доски <input name="title" required autoFocus /></label>}
        <label>Название колонки <input name="stageTitle" required autoFocus={adding === "addStage"} /></label>
        <label>Агент колонки <select aria-label="Агент колонки" name="role" defaultValue="coder">
          {roles.map(role => <option key={role}>{role}</option>)}
        </select></label>
        <button type="submit">Создать</button>
        <button type="button" onClick={() => setAdding(null)}>Отмена</button>
      </form>}
      {/* The board fills the window and scrolls inside it, so the horizontal scrollbar stays in view however tall the columns are. */}
      <main className="flex min-h-0 flex-1 gap-4 overflow-auto p-3">
        {columns.map((s) => (
          <section key={s.title} className="min-w-72 flex-1 shrink-0">
            {s.id && <label>Агент <select aria-label={'Агент колонки ' + s.title} value={s.role}
                onChange={event => send("setStageRole", {stage: s.id, role: event.target.value})}>
                {[...new Set([...roles, s.role])].map(role => <option key={role}>{role}</option>)}
              </select></label>}
            {s.id && (
              <button onClick={() => send("configure", { stage: s.id })}>
                Критерии приёмки
              </button>
            )}
            <div
              onClickCapture={(e) => {
                const a = e.target.closest("a");
                if (a) {
                  if (a.dataset.workerChat) {
                    e.preventDefault();
                    e.stopPropagation();
                    send("chat", {card:a.dataset.workerChat});
                    return;
                  }
                  if (a.dataset.closeCard) {
                    e.preventDefault();
                    e.stopPropagation();
                    send("close", {card:a.dataset.closeCard, kind:a.dataset.closeKind});
                    return;
                  }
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
      <footer className="flex shrink-0 items-center gap-3 border-t border-line p-3">
        <button onClick={() => send("closedList", { kind: "cancelled" })}>Отменённые: {closedCount("cancelled")}</button>
        <button onClick={() => send("closedList", { kind: "archived" })}>Выполненные: {closedCount("archived")}</button>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("board")).render(
  <MemoryRouter>
    <Board />
  </MemoryRouter>,
);
