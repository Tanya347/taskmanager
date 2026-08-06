import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerFlowchartHandlers() {
    ipcMain.handle('flowcharts:getByDate', async(_, date: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM flowcharts WHERE date = ?', [date]
        )
        const row = rows[0] as RowDataPacket | undefined
        if(!row) return null
        return {
            ...row,
            nodes: row.nodes ? JSON.parse(row.nodes as string) : [],
            edges: row.edges ? JSON.parse(row.edges as string) : []
        }
    })

    ipcMain.handle('flowcharts:save', async (_, date: string, nodes: unknown[], edges: unknown[]) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM flowcharts WHERE date = ?', [date]
        )
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE flowcharts SET nodes = ?, edges = ?, updated_at = ? WHERE date = ?',
                [JSON.stringify(nodes), JSON.stringify(edges), now, date]
            )
        } else {
            const id = randomUUID()
            await conn.execute(
                'INSERT INTO flowcharts (id, topic_id, nodes, edges, created_at, updated_at) VALUES (?,?,?,?,?,?)',
                [id, date, JSON.stringify(nodes), JSON.stringify(edges), now, now]
            )
        }
    })
}