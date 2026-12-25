// Ticking and deleting a task from the client, whether it repeats or not.
import type { TodayTodo } from "@/lib/todos";
import { completeTodo, deleteSeries, deleteTodo, setTurnDone, uncompleteTodo, type TodoResult } from "./todo-actions";

const GONE: TodoResult = { ok: false, error: "This task no longer exists." };

export async function toggleTask(todo: TodayTodo): Promise<TodoResult> {
  if (todo.series && todo.dueDate) return setTurnDone(todo.series.id, todo.dueDate, !todo.done);
  if (todo.id === null) return GONE;
  return todo.done ? uncompleteTodo(todo.id) : completeTodo(todo.id);
}

export async function deleteTask(todo: TodayTodo): Promise<TodoResult> {
  if (todo.series) return deleteSeries(todo.series.id);
  return todo.id === null ? GONE : deleteTodo(todo.id);
}
