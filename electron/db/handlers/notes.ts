import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerNoteHandlers() {
    ipcMain.handle('notes:list', async(_, entityType: string, entityId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM notes WHERE entity_type = ? AND entity_id = ?',
            [entityType, entityId]
        )
        return rows[0] ?? null
    })

    ipcMain.handle('notes:save', async (_, entityType: string, entityId: string, content: string) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM notes WHERE entity_type = ? AND entity_id = ?',
            [entityType ?? null, entityId ?? null]
        )
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE entity_type = ? AND entity_id = ?',
                [content ?? null, entityType ?? null, entityId ?? null]
            )
        } else {
            const id = randomUUID()
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            await conn.execute(
                'INSERT INTO notes (id, entity_type, entity_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
                [id, entityType ?? null, entityId ?? null, content ?? null, now, now]
            )
        }
    })
}