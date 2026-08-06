import { ipcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningFieldsHandlers() {
  ipcMain.handle("learning:fields:list", async () => {
    const connection = getConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `
        SELECT f.*,
            COUNT(DISTINCT t.id) AS topic_count,
            SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_count,
            COUNT(DISTINCT s.id) AS subtopic_count,
            SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
        FROM learning_fields f
        LEFT JOIN learning_topics t ON t.field_id = f.id
        LEFT JOIN learning_subtopics s ON s.topic_id = t.id
        GROUP BY f.id
        ORDER BY f.updated_at DESC
      `
    );
    return rows;
  })

  ipcMain.handle('learning:fields:get', async (_, id: string) => {
    const conn = getConnection()
    const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM learning_fields WHERE id = ?', [id])
    return rows[0] ?? null
  })

  ipcMain.handle('learning:fields:create', async (_, data: Record<string, unknown>) => {
    const conn = getConnection();
    const id = randomUUID();
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await conn.execute(
        'INSERT INTO learning_fields (id, name, description, color, created_at, updated_at) VALUES (?,?,?,?,?,?)',
        [id, data.name, data.description || null, data.color || null, now, now] as any[]
    )
    const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM learning_fields WHERE id = ?', [id])
    return rows[0]
  })

  ipcMain.handle('learning:fields:update', async(_, id: string, data: Record<string, unknown>) => {
    const conn = getConnection()
    const fields = ['name', 'description', 'color']
    const updates: string[] = []
    const values: (string | null)[] = []
    for(const f of fields) {
        if(f in data) {
            updates.push(`${f} = ?`);
            values.push((data[f] as string) ?? null)
        }
    }
    if(!updates.length) return
    values.push(id)
    await conn.execute(`UPDATE learning_fields SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values)
  })

  ipcMain.handle('learning:fields:delete', async(_, id: string) => {
    const conn = getConnection()
    await conn.execute('DELETE FROM learning_fields WHERE id = ?', [id])
  })
}
