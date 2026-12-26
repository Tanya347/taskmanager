import { RowDataPacket } from "mysql2";
import { getConnection } from "./connection";

type DatedTable = 'tasks' | 'learning_subtopics'

export interface StatusDates {
    start_date?: string | null
    end_date?: string | null
}

const FINISHED = ['completed', 'cancelled']

// Local calendar date (toISOString() would give the UTC day)
function today(): string {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Dates for a newly created item: only fills in what the caller left blank. */
export function datesForNewItem(data: Record<string, unknown>): StatusDates {
    const start = (data.start_date as string) || null
    const end = (data.end_date as string) || null
    return {
        start_date: data.status === 'in_progress' ? start ?? today() : start,
        end_date: FINISHED.includes(data.status as string) ? end ?? today() : end,
    }
}

/**
 * Date changes implied by a status change:
 *  - in progress: set start date, and drop the end date if the item is being reopened
 *  - completed / cancelled: set end date
 *  - anything else (backlog, on hold, not started): clear both
 * Dates that are already set are kept rather than overwritten.
 */
export async function datesForStatusChange(table: DatedTable, id: string, status: unknown): Promise<StatusDates> {
    if(!status) return {}
    const [rows] = await getConnection().execute<RowDataPacket[]>(
        `SELECT status, start_date, end_date FROM ${table} WHERE id = ?`,
        [id]
    )
    const current = rows[0]
    if(!current || current.status === status) return {}

    if(status === 'in_progress') {
        return {
            start_date: current.start_date ?? today(),
            end_date: FINISHED.includes(current.status) ? null : current.end_date,
        }
    }
    if(FINISHED.includes(status as string)) {
        return { end_date: current.end_date ?? today() }
    }
    return { start_date: null, end_date: null }
}
