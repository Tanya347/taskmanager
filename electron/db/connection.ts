import { Pool, Client, types, ClientConfig } from "pg";
import { app } from "electron";
import fs from "fs";
import path from "path";

// Hand values to the app as plain JSON-friendly types
types.setTypeParser(types.builtins.DATE, v => v)
types.setTypeParser(types.builtins.TIMESTAMP, v => v)
types.setTypeParser(types.builtins.INT8, v => Number(v))      // COUNT / SUM
types.setTypeParser(types.builtins.NUMERIC, v => Number(v))

export interface DBConfig {
    url: string          // postgresql://user:password@host:port/database
    ca?: string          // server certificate (PEM), needed by Supabase
}

export type RowDataPacket = Record<string, any>

// Separate file from the old MySQL db-config.json, so switching back stays possible
const configPath = path.join(app.getPath("userData"), "supabase-config.json");

let pool: Pool | null = null;

export function loadConfig(): DBConfig | null {
    try {
        if(fs.existsSync(configPath)) {
            return JSON.parse(fs.readFileSync(configPath, 'utf-8'))
        }
    } catch {}
    return null;
}

export function saveConfig(config: DBConfig) {
    fs.mkdirSync(path.dirname(configPath), {recursive: true});
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), { mode: 0o600 })
}

function clientConfig(config: DBConfig): ClientConfig {
    const url = new URL(config.url)
    const local = ['localhost', '127.0.0.1'].includes(url.hostname)
    // sslmode in the URL would override the settings below
    url.searchParams.delete('sslmode')
    return {
        connectionString: url.toString(),
        ssl: local ? false : { rejectUnauthorized: true, ca: config.ca?.trim() || undefined },
        connectionTimeoutMillis: 10000,
    }
}

export async function testConnection(config: DBConfig): Promise<void> {
    const client = new Client(clientConfig(config))
    await client.connect()
    await client.end()
}

export async function connect(config: DBConfig): Promise<void> {
    const next = new Pool({ ...clientConfig(config), max: 5, idleTimeoutMillis: 30000 })
    // A dropped idle connection is replaced on the next query; without this listener it would crash the app
    next.on('error', err => console.error('Database connection lost:', err.message))
    try {
        await next.query('SELECT 1')
    } catch (err) {
        await next.end()
        throw err
    }
    await disconnect()
    pool = next
}

export function getConnection() {
    const current = pool
    if(!current) {
        throw new Error("Database connection not established");
    }
    return {
        /** Runs one statement written with `?` placeholders. */
        async execute<T = RowDataPacket[]>(sql: string, params: unknown[] = []): Promise<[T, unknown]> {
            let n = 0
            const result = await current.query(sql.replace(/\?/g, () => `$${++n}`), params)
            return [result.rows as T, undefined]
        },
        /** Runs a multi-statement script with no parameters. */
        async script(sql: string): Promise<void> {
            await current.query(sql)
        },
    }
}

export function isConnected(): boolean {
    return pool !== null;
}

export async function disconnect(): Promise<void> {
    if(pool) {
        const old = pool
        pool = null
        try { await old.end(); } catch {}
    }
}
