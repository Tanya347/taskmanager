import { ipcMain, IpcMain } from "electron";
import { getConnection } from "../../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID} from "crypto";

function parseEntry(row: RowDataPacket) {
    return {
        ...row,
        tags: row.tags ? JSON.parse(row.tags as string) : [],
    }
}

export function registerJournalHandlers() {

    // Distinct dates with entry count (for sidebar)
    ipcMain.handle('journal:listDates', async () => {
        const conn = getConnection();
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT date, COUNT(*) AS count FROM journal_entries GROUP BY date ORDER BY date DESC"
        );
        return rows
    })

    // Entries for a specific date
    ipcMain.handle('journal:listByDate', async (_, date: string) => {
        const conn = getConnection();
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM journal_entries WHERE date = ? ORDER BY created_at DESC",
            [date]
        );
        return (rows as RowDataPacket[]).map(parseEntry);
    })

    // get all entries
    ipcMain.handle('journal:get', async (_, id: string) => {
        const conn = getConnection();
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM journal_entries WHERE id = ?",
            [id]
        );
        const row = rows[0] as RowDataPacket | undefined;

        return row ? parseEntry(row) : null;
    });

    // create a new entry
    ipcMain.handle('journal:create', async (_, data: Record<string, unknown>) => {
        const conn = getConnection();
        const id = randomUUID();
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const date = (data.date as string) || now.slice(0,10);
        await conn.execute(
            "INSERT INTO journal_entries (id, date, content, tags, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [id, date, data.title || null, data.content || null, JSON.stringify(data.tags || []), data.color || null, now, now] as any[]
        );
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM journal_entries WHERE id = ?",
            [id]
        );
        return parseEntry(rows[0] as RowDataPacket);
    });

    ipcMain.handle('journal:update', async (_, id: string, data: Record<string, unknown>) => {
        const conn = getConnection();
        const updates: string[] = [];
        const values: (string | null)[] = [];

        for (const f of ['title', 'content', 'color']) {
            if (f in data && data[f] !== undefined) {
                updates.push(`${f} = ?`);
                values.push((data[f] as string) ?? null);
            }
        }

        if ('tags' in data && data['tags'] !== undefined) {
            updates.push(`tags = ?`);
            values.push(JSON.stringify(data['tags']));
        }
        if(!updates.length) return
        values.push(id)
        await conn.execute(`UPDATE journal_entries SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
    });

    ipcMain.handle('journal:delete', async (_, id: string) => {
        const conn = getConnection();
        await conn.execute("DELETE FROM journal_entries WHERE id = ?", [id]);
    });

    // Full-text search across title + content
    ipcMain.handle('journal:search', async (_, query: string) => {
        const conn = getConnection();
        const like = `%${query}%`;
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT id, date, title, category, tags FROM journal_entries WHERE title LIKE ? OR content LIKE ? ORDER BY date DESC LIMIT 30",
            [like, like]
        );
        return (rows as RowDataPacket[]).map(parseEntry);
    })
}