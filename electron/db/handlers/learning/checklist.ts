import { ipcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningChecklistHandlers() {
    ipcMain.handle('learning:checklist:list', async(_, subtopicId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM learning_checklist_items WHERE subtopic_id = ? ORDER BY position, created_at',
            [subtopicId]
        )
        return rows
    })

    ipcMain.handle('learning:checklist:create', async (_, subtopicId: string, name: string) => {
        const conn = getConnection()
        const id = randomUUID()
        await conn.execute(
            'INSERT INTO learning_checklist_items (id, subtopic_id, name, done, position) VALUES (?,?,?,0,0)',
            [id, subtopicId, name]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM learning_checklist_items WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('learning:checklist:toggle', async(_, id: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT done from learning_checklist_items WHERE id=?', [id])
        const current = (rows[0] as RowDataPacket)?.done
        const next = current ? 0 : 1
        await conn.execute('UPDATE learning_checklist_items SET done=? WHERE id = ?', [next, id] as any[])
        return {done : !!next}
    })

    ipcMain.handle('learning:checklist:update', async(_, id:string, name: string) => {
        const conn = getConnection()
        await conn.execute('UPDATE learning_checklist_items SET name=? WHERE id = ?', [name, id])
    })

    ipcMain.handle('learning:checklist:delete',async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM learning_checklist_items WHERE id = ?', [id])
    })
}