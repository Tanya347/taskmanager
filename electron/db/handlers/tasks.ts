import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";
import { datesForNewItem, datesForStatusChange } from "../status-dates";

export function registerTaskHandlers() {
    ipcMain.handle('tasks:list', async(_, featureId?: string) => {
        const conn = getConnection()
        let sql = `
            SELECT t.*,
                COUNT(s.id) AS subtask_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtask_count
            FROM tasks t
            LEFT JOIN subtasks s ON s.task_id = t.id
        `
        const params: string[] = []
        if(featureId) {
            sql += ' WHERE t.feature_id = ?'
            params.push(featureId)
        }
        sql += ' GROUP BY t.id ORDER BY t.position ASC, t.created_at DESC'
        const [rows] = await conn.execute<RowDataPacket[]>(sql, params)
        return rows
    })

    ipcMain.handle('tasks:get', async (_, id: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            `SELECT t.*,
                COUNT(s.id) AS subtask_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtask_count
            FROM tasks t LEFT JOIN subtasks s ON s.task_id = t.id
            WHERE t.id = ? GROUP BY t.id`,
            [id]
        )
        return rows[0] ?? null
    })

    ipcMain.handle('tasks:create', async(_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        const [posRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM tasks WHERE feature_id = ? AND status = ?',
            [data.feature_id as string | null || null, data.status as string || 'backlog']
        )
        const position = (posRows[0] as RowDataPacket).next_pos ?? 0
        const dates = datesForNewItem(data)
        await conn.execute(
            `INSERT INTO tasks(id, feature_id, name, description, status, priority, type, due_date, start_date, end_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [id, data.feature_id || null, data.name, data.description || null, data.status || 'backlog', data.priority || 'medium', data.type || 'feature', data.due_date || null, dates.start_date, dates.end_date, position, now, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM tasks WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('tasks:update', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const dates = await datesForStatusChange('tasks', id, data.status)
        data = { ...data, ...dates }
        const fields = ['name','description','status','priority', 'type', 'due_date', 'start_date', 'end_date', 'position', 'feature_id']
        const updates: string[] = []
        const values: (string | number | null)[] = []
        for(const field of fields) {
            if(field in data) {
                updates.push(`${field} = ?`)
                values.push((data[field] as string | number | null) ?? null)
            }
        }
        if(updates.length === 0) return
        values.push(id)
        await conn.execute(
            `UPDATE tasks SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            values
        )
        return dates
    })

    ipcMain.handle('tasks:updateStatus', async(_, id: string, status: string) => {
        const conn = getConnection()
        const dates = await datesForStatusChange('tasks', id, status)
        const columns = Object.keys(dates).map(c => `${c} = ?, `).join('')
        await conn.execute(
            `UPDATE tasks SET status = ?, ${columns}updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [status ?? null, ...Object.values(dates), id ?? null]
        )
        return dates
    })

    ipcMain.handle('tasks:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM tasks WHERE id = ?', [id])
    })

    ipcMain.handle('tasks:deleteMany', async(_, ids: string[]) => {
        if(!ids.length) return
        const conn = getConnection()
        const placeholders = ids.map(() => '?').join(',')
        await conn.execute(`DELETE FROM tasks WHERE id IN (${placeholders})`, ids)
    })

    ipcMain.handle('tasks:reorder', async(_, updates: {id: string; position: number}[]) => {
        const conn = getConnection()
        for(const {id, position} of updates) {
            await conn.execute('UPDATE tasks SET position = ?  WHERE id = ?', [position, id])
        }
    })
}