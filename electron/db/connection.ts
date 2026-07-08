import mysql from "mysql2/promise";
import { app } from "electron";
import fs from "fs";
import path from "path";

let connection: mysql.Connection | null = null;

export interface DBConfig {
    host: string
    port: number
    user: string
    password: string
    database: string
}

const configPath = path.join(app.getPath("userData"), "db-config.json");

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
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
}

export async function connect(config: DBConfig): Promise<void> {
    if(connection) {
        try { await connection.end(); } catch {}
        connection = null;
    }
    connection = await mysql.createConnection({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        timezone: '+00:00',
        dateStrings: true,
    })
}

export function getConnection(): mysql.Connection {
    if(!connection) {
        throw new Error("Database connection not established");
    }
    return connection;
}

export function isConnected(): boolean {
    return connection !== null;
}

export async function disconnect(): Promise<void> {
    if(connection) {
        try { await connection.end(); } catch {}
        connection = null;
    }
}