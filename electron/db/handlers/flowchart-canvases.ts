import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerFlowchartCanvasHandlers() {
    ipcMain.handle('flowcharts:canvas:get', async(_, name: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM flowchart_canvases WHERE name = ?', [name]
        )
        const row = rows[0] as RowDataPacket | undefined
        if(!row) return null
        return {
            ...row,
            nodes: row.nodes ? JSON.parse(row.nodes as string) : [],
            edges: row.edges ? JSON.parse(row.edges as string) : []
        }
    })

    ipcMain.handle('flowcharts:canvas:save', async (_, name: string, nodes: unknown[], edges: unknown[]) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM flowchart_canvases WHERE name = ?', [name]
        )
        
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE flowchart_canvases SET nodes = ?, edges = ? WHERE name = ?',
                [JSON.stringify(nodes), JSON.stringify(edges), name] as any[]
            )
        } else {
            const id = randomUUID()
            await conn.execute(
                'INSERT INTO flowchart_canvases (id, name, nodes, edges) VALUES (?,?,?,?)',
                [id, name, JSON.stringify(nodes), JSON.stringify(edges)]
            )
        }
    })
}