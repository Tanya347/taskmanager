import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { randomUUID } from "crypto";

export function registerFeatureHandlers() {
    ipcMain.handle('features:list', async(_, category?: string) => {
        const conn = getConnection()
        let sql = `
            SELECT f.*,
                COUNT(t.id) AS task_count,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS completed_task_count
            FROM features f
            LEFT JOIN tasks t ON t.feature_id = f.id
        `
        const params: string[] = []
        if(category) {
            sql += ' WHERE f.category = ?'
            params.push(category)
        }
        sql += ' GROUP BY f.id ORDER BY f.updated_at DESC'
        const [rows] = await conn.execute<RowDataPacket[]>(sql, params)
        return rows
    })

    ipcMain.handle('features:get', async (_, id: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM features WHERE id = ?', [id])
        return rows[0] ?? null
    })

    ipcMain.handle('features:create', async (_, data: Record<string, unknown>) => {
        const conn = getConnection();
        const id = randomUUID();
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await conn.execute(
            'INSERT INTO features (id, name, description, status, category, priority, due_date, start_date, color, icon, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
            [id, data.name, data.description || null, data.status || 'backlog', data.category || 'work', data.priority || 'medium', data.due_date || null, data.start_date || null, data.color || null, data.icon || null, now, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM features WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('features:update', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const fields = ['name', 'description', 'status', 'category', 'priority', 'due_date', 'start_date', 'color', 'icon']
        const updates: string[] = []
        const values: (string | number | null)[] = []
        for(const f of fields) {
            if(f in data) {
                updates.push(`${f} = ?`);
                values.push((data[f] as string | number | null) ?? null)
            }
        }
        if(!updates.length) return
        values.push(id)
        await conn.execute(`UPDATE features SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values)
    })

    ipcMain.handle('features:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM features WHERE id = ?', [id])
    })
    
    ipcMain.handle('features:deleteMany', async(_, ids: string[]) => {
        if(!ids.length) return
        const conn = getConnection()
        const placeholders = ids.map(() => '?').join(',')
        await conn.execute(`DELETE FROM features WHERE id IN (${placeholders})`, ids)
    })
}

