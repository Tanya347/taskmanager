import { ipcMain, shell } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLinkHandlers() {
    ipcMain.handle('links:list', async (_, entityType: string, entityId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM links WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC',
            [entityType, entityId]
        )
        return rows
    })

    ipcMain.handle('links:create', async (_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        await conn.execute(
            'INSERT INTO links (id, entity_type, entity_id, title, url, created_at) VALUES (?,?,?,?,?,?)',
            [id, data.entity_type, data.entity_id, data.title || null, data.url, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM links WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('links:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM links WHERE id = ?', [id])
    })

    ipcMain.handle('links:openExternal', async(_, url: string) => {
        await shell.openExternal(url)
    })
}