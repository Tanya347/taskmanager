import { getConnection } from "./connection";
import schema from "./schema.sql?raw";

export async function initSchema(): Promise<void> {
    await getConnection().script(schema)
}
