import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerSubtaskHandlers() {
    ipcMain.handle('subtasks:list', async(_, taskId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC, created_at ASC',
            [taskId]
        )
        return rows
    })

    ipcMain.handle('subtasks:create', async(_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        const [posRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM subtasks WHERE task_id = ?',
            [data.task_id as string]
        )
        const position = (posRows[0] as RowDataPacket).next_pos ?? 0
        await conn.execute(
            `INSERT INTO subtasks(id, task_id, name, description, status, due_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`,
            [id, data.task_id, data.name, data.description || null, data.status || 'backlog', data.due_date || null, position, now, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM subtasks WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('subtasks:update', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const fields = ['name','description','status','due_date','position']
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
            `UPDATE subtasks SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            values
        )
    })

    ipcMain.handle('subtasks:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM subtasks WHERE id = ?', [id])
    })

    ipcMain.handle('subtasks:toggle', async(_, id: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT status FROM subtasks WHERE id = ?', [id])
        const current = (rows[0] as RowDataPacket)?.status
        const next = current === 'completed' ? 'backlog' : 'completed'
        await conn.execute(
            'UPDATE subtasks SET status = ?, updated_at = CURRENT_TIMESTAMP where id = ?',
            [next, id]
        )
        return { status: next}
    })
}