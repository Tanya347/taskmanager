import { ipcMain, shell } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningLinkHandlers() {
    ipcMain.handle('learning:links:list', async (_, entityType: string, entityId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM learning_links WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC',
            [entityType, entityId]
        )
        return rows
    })

    ipcMain.handle('learning:links:create', async (_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        await conn.execute(
            'INSERT INTO learning_links (id, entity_type, entity_id, title, url, created_at) VALUES (?,?,?,?,?,?)',
            [id, data.entity_type, data.entity_id, data.title || null, data.url, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM learning_links WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('learning:links:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM learning_links WHERE id = ?', [id])
    })

    ipcMain.handle('learning:links:openExternal', async(_, url: string) => {
        await shell.openExternal(url)
    })
}