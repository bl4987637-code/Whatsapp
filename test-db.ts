import Database from "better-sqlite3";
const db = new Database(":memory:");
console.log("SQLite is working!");
db.close();
