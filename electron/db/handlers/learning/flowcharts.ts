import { ipcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerLearningFlowchartHandlers() {
    ipcMain.handle('learning:flowcharts:getByTopic', async(_, topicId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM learning_flowcharts WHERE topic_id = ?', [topicId]
        )
        const row = rows[0] as RowDataPacket | undefined
        if(!row) return null
        return {
            ...row,
            nodes: row.nodes ? JSON.parse(row.nodes as string) : [],
            edges: row.edges ? JSON.parse(row.edges as string) : []
        }
    })

    ipcMain.handle('learning:flowcharts:save', async (_, topicId: string, nodes: unknown[], edges: unknown[]) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM learning_flowcharts WHERE topic_id = ?', [topicId]
        )
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE learning_flowcharts SET nodes = ?, edges = ?, updated_at = ? WHERE topic_id = ?',
                [JSON.stringify(nodes), JSON.stringify(edges), now, topicId]
            )
        } else {
            const id = randomUUID()
            await conn.execute(
                'INSERT INTO learning_flowcharts (id, topic_id, nodes, edges, created_at, updated_at) VALUES (?,?,?,?,?,?)',
                [id, topicId, JSON.stringify(nodes), JSON.stringify(edges), now, now]
            )
        }
    })
}