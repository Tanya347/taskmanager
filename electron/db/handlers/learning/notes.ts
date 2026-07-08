import { ipcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningNoteHandlers() {
    ipcMain.handle('learning:notes:get', async(_, entityType: string, entityId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM learning_notes WHERE entity_type = ? AND entity_type = ?',
            [entityType, entityId]
        )
        return rows[0] ?? null
    })

    ipcMain.handle('learning:notes:save', async (_, entityType: string, entityId: string, content: string) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM learning_notes WHERE entity_type = ? AND entity_id = ?',
            [entityType, entityId]
        )
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE learning_notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE entity_type = ? AND entity_id = ?',
                [content, entityType, entityId]
            )
        } else {
            const id = randomUUID()
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            await conn.execute(
                'INSERT INTO learning_notes (id, entity_type, entity_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
                [id, entityType, entityId, content, now, now]
            )
        }
    })
}