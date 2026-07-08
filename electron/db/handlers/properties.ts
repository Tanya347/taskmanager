import { ipcMain } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";

export function registerPropertyHandlers() {
    ipcMain.handle('properties:getDefinitions', async(_, entityType: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM property_definitions WHERE entity_type = ? ORDER BY position ASC',
            [entityType]
        )
        return (rows as RowDataPacket[]).map(row => ({
            ...row,
            options: row.options ? JSON.parse(row.options as string) : []
        }))
    })

    ipcMain.handle('properties.createDefinition', async(_, data: Record<string, unknown>) => {
        const conn = getConnection()
        const id = randomUUID()
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const [posRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM property_definitions WHERE entity_type = ?',
            [data.entity_type as string]
        )
        const position = (posRows[0] as RowDataPacket).next_pos ?? 0
        const options = data.options ? JSON.stringify(data.options) : null
        await conn.execute(
            'INSERT INTO property_definitions (id, entity_type, name, field_type, options, position, created_at) VALUES (?,?,?,?,?,?,?)',
            [id, data.entity_type, data.name, data.field_type, options, position, now] as any[]
        )
        const [rows] = await conn.execute<RowDataPacket[]>('SELECT * FROM property_definitions WHERE id = ?', [id])
        const row = rows[0] as RowDataPacket
        return { ...row, options: row.options ? JSON.parse(row.options as string) : []}
    })

    ipcMain.handle('properties:updateDefinition', async(_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection()
        const updates: string[] = []
        const values: (string | null)[] = []
        if('name' in data) {
            updates.push('name = ?');
            values.push(data.name as string)
        }
        if('options' in data) {
            updates.push('options = ?');
            values.push(JSON.stringify(data.options))
        }
        if(updates.length === 0)
            return
        values.push(id)
        await conn.execute(`UPDATE property_definitions SET ${updates.join(', ')} WHERE id = ?`, values)
    })

    ipcMain.handle('properties:deleteDefinition', async(_, id: string) => {
        const conn = getConnection()
        await conn.execute('DELETE FROM property_definitions WHERE id = ?', [id])
    })

    ipcMain.handle('properties:getValues', async(_, entityId: string) => {
        const conn = getConnection()
        const [rows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM property_values WHERE entity_id = ?', [entityId]
        )
        return rows
    })

    ipcMain.handle('properties:setValue', async(_, definitionId: string, entityId: string, value: string) => {
        const conn = getConnection()
        const [existing] = await conn.execute<RowDataPacket[]>(
            'SELECT id FROM property_values WHERE definition_id = ? AND entity_id = ?',
            [definitionId, entityId]
        )
        if((existing as RowDataPacket[]).length > 0) {
            await conn.execute(
                'UPDATE property_values SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE definition_id = ? AND entity_id = ?',
                [value, definitionId, entityId]
            )
        } else {
            const id = randomUUID()
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            await conn.execute(
                'INSERT INTO property_values (id, definition_id, entity_id, value, created_at, updated_at) VALUES (?,?,?,?,?,?)',
                [id, definitionId, entityId, value, now, now]
            )
        }
    })
}