import pg from "pg";
import dotenv from "dotenv";
dotenv.config();
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL is not set in environment variables");
}
export const db = new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
});
