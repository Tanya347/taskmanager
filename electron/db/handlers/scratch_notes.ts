import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerScratchNoteHandlers() {
    ipcMain.handle('scratch:list', async() => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT id, title, updated_at, created_at FROM scratch_notes ORDER BY updated_at DESC'
        )
        return rows
    })

    ipcMain.handle('scratch:get', async(_, id: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM scratch_notes WHERE id = ?', [id]
        )
        return rows[0] ?? null
    })

    ipcMain.handle('scratch:create', async(_, title: string) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await conn.execute(
            'INSERT INTO scratch_notes (id, title, content, created_at, updated_at) VALUES (?,?,?,?,?)',
            [id, title || 'Untitled', null, now, now]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM scratch_notes WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('scratch:updateTitle', async(_, id: string, title: string) => {
        const conn = getConnection()
        await conn.execute(
            'UPDATE scratch_notes SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [title, id]
        )
    })

    ipcMain.handle('scratch:saveContent', async (_, id: string, content: string) => {
        const conn = getConnection()
        await conn.execute(
            'UPDATE scratch_notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [content, id]
        )
    })

    ipcMain.handle('scratch:delete', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM scratch_notes WHERE id = ?', [id])
    })

    // Get or create the single persistent scratchpad (not keyed by date)
    ipcMain.handle('scratch:getScratchPad', async() => {
        const conn = getConnection()
        const FIXED_TITLE = '__scratch__'
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM scratch_notes WHERE title = ? LIMIT 1', [FIXED_TITLE]
        )
        if ((rows as RowDataPacket[]).length > 0) return rows[0]
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        await conn.execute(
            'INSERT INTO scratch_notes (id, title, content, created_at, updated_at) VALUES (?,?,?,?,?)',
            [id, FIXED_TITLE, null, now, now]
        )
        const [newRows] = await conn.execute<RowDataPacket[]>('SELECT * FROM scratch_notes WHERE id = ?', [id])
        return newRows[0]
    })
}