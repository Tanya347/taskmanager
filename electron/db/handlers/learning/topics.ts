import { ipcMain } from "electron";
import { getConnection, RowDataPacket } from "../../connection";
import { randomUUID } from "crypto";

export function registerLearningTopicHandlers() {
    ipcMain.handle('learning:topics:list', async(_, fieldId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(`
            SELECT t.*,
                COUNT(s.id) AS subtopic_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
                FROM learning_topics t
                LEFT JOIN (
                    SELECT topic_id, id AS subtopic_id FROM learning_subtopics
                    UNION
                    SELECT topic_id, subtopic_id FROM learning_subtopic_topics
                ) m ON m.topic_id = t.id
                LEFT JOIN learning_subtopics s ON s.id = m.subtopic_id
                WHERE t.field_id = ?
                GROUP BY t.id
                ORDER BY t.position ASC, t.created_at ASC
        `, [fieldId])
        return rows
    })

    ipcMain.handle('learning:topics:create', async(_, data: Record<string, unknown>) => {
        const conn =  getConnection()
        const id = randomUUID()
        const now =  new Date().toISOString().slice(0, 19).replace('T', ' ')
        const [posRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(MAX(position), 1) + 1 AS next_pos FROM learning_topics WHERE field_id = ?',
            [data.field_id as string]
        )
        const position = (posRows[0] as RowDataPacket).next_pos ?? 0
        await conn.execute(
            'INSERT INTO learning_topics (id, field_id, name, description, status, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [id, data.field_id, data.name, data.description || null, data.status || 'not_started', position, now, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>(`
            SELECT t.*, COUNT(s.id) AS subtopic_count, SUM(CASE WHEN s.status='completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
            FROM learning_topics t LEFT JOIN learning_subtopics s ON s.topic_id= t.id
            WHERE t.id = ? GROUP BY t.id`
        ,[id])
        return rows [0]
    })

    ipcMain.handle('learning:topics:update', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const fields = ['name', 'description', 'status', 'position']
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
        await conn.execute(`UPDATE learning_topics SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values)
    })

    ipcMain.handle('learning:topics:delete', async (_, id: string) => {
        const conn = getConnection()
        // Deleting a topic cascades to its subtopics, so first hand over any that also live in another topic
        await conn.execute(`
            UPDATE learning_subtopics s
            SET topic_id = other.topic_id
            FROM (
                SELECT subtopic_id, MIN(topic_id) AS topic_id
                FROM learning_subtopic_topics
                WHERE topic_id <> ?
                GROUP BY subtopic_id
            ) other
            WHERE other.subtopic_id = s.id AND s.topic_id = ?
        `, [id, id])
        await conn.execute(`
            DELETE FROM learning_subtopic_topics x
            USING learning_subtopics s
            WHERE s.id = x.subtopic_id AND s.topic_id = x.topic_id
        `)
        await conn.execute('DELETE FROM learning_topics WHERE id = ?', [id])
    })
}