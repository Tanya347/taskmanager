import { ipcMain } from "electron";
import { getConnection, RowDataPacket } from "../connection";
import { randomUUID } from "crypto";

const LINK_COLUMNS = { task: 'task_id', project: 'project_id', topic: 'topic_id' }

export function registerGoalHandlers() {
    ipcMain.handle('goals:list', async () => {
        const conn = getConnection()
        const [goals] = await conn.execute<RowDataPacket[]>('SELECT * FROM goals ORDER BY claimed_at IS NOT NULL, created_at DESC')
        const [items] = await conn.execute<RowDataPacket[]>('SELECT * FROM goal_progress ORDER BY item_type, name')
        return goals.map(g => ({ ...g, items: items.filter(i => i.goal_id === g.id) }))
    })

    // Everything a goal can be linked to
    ipcMain.handle('goals:options', async () => {
        const [rows] = await getConnection().execute<RowDataPacket[]>(`
            SELECT 'task' AS type, t.id, t.name, f.name AS context, t.status IN ('completed', 'cancelled') AS closed
            FROM tasks t LEFT JOIN features f ON f.id = t.feature_id
            UNION ALL
            SELECT 'project', id, name, NULL, status IN ('completed', 'cancelled') FROM features
            UNION ALL
            SELECT 'topic', t.id, t.name, f.name, FALSE
            FROM learning_topics t JOIN learning_fields f ON f.id = t.field_id
            ORDER BY type, name
        `)
        return rows
    })

    ipcMain.handle('goals:save', async (_, data: { id?: string, name: string, reward: string, reward_url?: string, items: unknown[] }) => {
        await getConnection().execute(
            'SELECT save_goal(?, ?, ?, ?, ?::jsonb)',
            [data.id ?? randomUUID(), data.name, data.reward, data.reward_url ?? null, JSON.stringify(data.items)]
        )
    })

    // Adds or removes one link, for the panels of a task, project or topic
    ipcMain.handle('goals:link', async (_, goalId: string, type: keyof typeof LINK_COLUMNS, itemId: string, linked: boolean) => {
        const column = LINK_COLUMNS[type]
        if (!column) throw new Error('Unknown item type')
        await getConnection().execute(
            linked
                ? `INSERT INTO goal_items (goal_id, ${column}) VALUES (?, ?) ON CONFLICT DO NOTHING`
                : `DELETE FROM goal_items WHERE goal_id = ? AND ${column} = ?`,
            [goalId, itemId]
        )
    })

    ipcMain.handle('goals:claim', async (_, id: string, claimed: boolean) => {
        await getConnection().execute(
            "UPDATE goals SET claimed_at = CASE WHEN ?::boolean THEN now() AT TIME ZONE 'utc' END WHERE id = ?",
            [claimed, id]
        )
    })

    ipcMain.handle('rewards:list', async () => {
        const [rows] = await getConnection().execute<RowDataPacket[]>('SELECT id, name, done FROM rewards ORDER BY done, created_at, name')
        return rows
    })

    ipcMain.handle('rewards:add', async (_, name: string) => {
        await getConnection().execute('INSERT INTO rewards (id, name) VALUES (?, ?)', [randomUUID(), name.trim()])
    })

    ipcMain.handle('rewards:setDone', async (_, id: string, done: boolean) => {
        await getConnection().execute('UPDATE rewards SET done = ?::boolean WHERE id = ?', [done, id])
    })

    ipcMain.handle('rewards:delete', async (_, id: string) => {
        await getConnection().execute('DELETE FROM rewards WHERE id = ?', [id])
    })

    ipcMain.handle('goals:delete', async (_, id: string) => {
        await getConnection().execute('DELETE FROM goals WHERE id = ?', [id])
    })
}
