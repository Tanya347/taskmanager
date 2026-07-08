import { ipcMain, dialog, shell, app } from "electron";
import { getConnection } from "../connection";
import { RowDataPacket } from "mysql2";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

function uuid(): string {
    return randomUUID()
}

export function registerAttachmentHandlers() {
    ipcMain.handle('attachments:list', async (_, entityType: string, entityId: string) => {
        const conn = getConnection();
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM attachments WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
            [entityType, entityId]
        );
        return rows;
    });
}

ipcMain.handle('attachments:add', async (_, entityType: string, entityId: string) => {
    const result = await dialog.showOpenDialog({
        properties: ['openFile', 'multiSelections'],
        filters: [
            { name: 'All Files', extensions: ['*']},
            { name: 'Images', extensions: ['jpg','jpeg','png','gif','webp']},
            { name: 'Documents', extensions: ['pdf','doc','docx','txt','md']}
        ]
    })

    if (result.canceled || !result.filePaths.length) {
        return null;
    }

    const conn = getConnection();

    const storageDir = path.join(app.getPath('userData'), 'attachments');

    fs.mkdirSync(storageDir, { recursive: true });

    const inserted = []

    for (const filePath of result.filePaths) {
        const id = uuid();
        const fileName = path.basename(filePath);
        const ext = path.extname(filePath);
        const destFileName = `${id}${ext}`
        const destPath = path.join(storageDir, destFileName);

        fs.copyFileSync(filePath, destPath);
        const stat = fs.statSync(destPath);
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

        await conn.execute(
            "INSERT INTO attachments (id, entity_type, entity_id, file_name, file_path, file_type, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [id, entityType, entityId, fileName, destPath, ext.replace('.', ''), stat.size, now]
        );
        const [rows] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM attachments WHERE id = ?",
            [id]
        );
        inserted.push(rows[0]);
    }

    return inserted;
})

ipcMain.handle('attachments:delete', async (_, id: string) => {
    const conn = getConnection();
    const [rows] = await conn.execute<RowDataPacket[]>(
        "SELECT * FROM attachments WHERE id = ?",
        [id]
    );
    const row = (rows as RowDataPacket[])[0];
    if(row?.file_path) {
        try {
            fs.unlinkSync(row.file_path as string);
        } catch (error) {
            console.error('Error deleting file:', error);
        }
    }
    await conn.execute("DELETE FROM attachments WHERE id = ?", [id]);
})

ipcMain.handle('attachments:open', async (_, filePath: string) => {
    await shell.openPath(filePath);
});