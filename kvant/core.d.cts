export interface Task {
    id: string;
    title: string;
    status: string;
    assignee: string[];
    dependencies: string[];
    labels: string[];
    createdDate: string;
    type?: string;
    description?: string;
}
export function parseTask(content: string): Task;
export function serializeTask(task: Task, originalContent?: string): string;
export function parseFrontmatter(content: string): {content: string; data: Record<string, unknown>};
export function stringifyFrontmatter(content: string, data: Record<string, unknown>): string;
