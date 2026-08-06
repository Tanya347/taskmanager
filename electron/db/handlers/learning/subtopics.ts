import { ipcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningSubtopicHandlers() {
    
    ipcMain.handle('learning:subtopics:list', async(_, topicId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM learning_subtopics WHERE topic_id = ? ORDER BY position ASC, created_at ASC',
            [topicId]
        )
        return rows
    })

    // All subtopics for a field (used by status/calender views)
    ipcMain.handle('learning:subtopics:listByField', async (_, fieldId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(`
                SELECT s.*, t.name AS topic_name, t.field_id
                FROM learning_subtopics s
                JOIN learning_topics t ON t.id = s.topic_id
                WHERE t.field_id = ?
                ORDER BY t.position ASC, s.position ASC
            `, [fieldId])
        return rows
    })

    // In-progress subtopics for My Day (with topic + field context)
    ipcMain.handle('learning:subtopics:inProgress', async() => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(`
                SELECT s.*, t.name as topic_name, t.field_id, f.name AS field_name
                FROM learning_subtopics s
                JOIN learning_topics t ON t.id = s.topic_id
                JOIN learning_fields f ON f.id = t.field_id
                WHERE s.status = 'in_progress'
                ORDER BY s.updated_at DESC
            `)
        return rows
    })

    ipcMain.handle('learning:subtopics:create', async(_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const [posRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM learning_subtopics WHERE topic_id=?',
            [data.topic_id as string]
        )
        const position = (posRows[0] as RowDataPacket).next_pos ?? 0
        await conn.execute(
            `INSERT INTO learning_subtopics (id, topic_id, name, description, status, start_date, end_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
            [id, data.topic_id, data.name, data.description || null, data.status || 'not_started',data.start_date || null, data.end_date || null, position, now, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM learning_subtopics WHERE id = ?', [id])
        return rows[0]
    })

    ipcMain.handle('learning:subtopics:update', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const fields = ['name', 'description', 'status', 'start_date', 'end_date', 'position']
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
        await conn.execute(`UPDATE learning_subtopics SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values)
    })

    ipcMain.handle('learning:subtopics:delete', async (_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM learning_subtopics WHERE id = ?', [id])
    })
}