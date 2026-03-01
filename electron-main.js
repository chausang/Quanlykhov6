
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Đường dẫn file database SQLite trên máy người dùng
const dbPath = path.join(app.getPath('userData'), 'easykho_pro.db');
let db;

try {
  db = new Database(dbPath);
  // Khởi tạo cấu trúc bảng nếu chưa có
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS departments (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS warehouses (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS maintenance_records (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS suppliers (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS computers (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS equipments (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS sub_categories (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS zones (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS export_types (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS condition_types (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS processing_statuses (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS equipment_types (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS asset_components (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS asset_assignments (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS cancelled_receipts (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, data TEXT);
    CREATE TABLE IF NOT EXISTS roles (id TEXT PRIMARY KEY, data TEXT);
  `);
} catch (err) {
  console.error('Failed to initialize database:', err);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "EasyKhoPro - Hệ Thống Quản Lý Kho Thông Minh",
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
    win.webContents.openDevTools(); // Mở console khi dev
  } else {
    // Đảm bảo đường dẫn này khớp với thư mục build của Vite
    const indexPath = path.join(__dirname, 'dist/index.html');
    console.log('Loading index from:', indexPath);
    win.loadFile(indexPath).catch(err => {
      console.error('Failed to load index.html:', err);
    });
    
    // Mở DevTools ở bản build để xem lỗi (Xóa dòng này khi đã fix xong)
    //win.webContents.openDevTools(); 
  }
}

// Bắt lỗi không mong muốn để không bị crash ngầm
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

app.whenReady().then(createWindow);

// --- CÁC IPC HANDLERS ---
ipcMain.handle('db-save', (event, { table, items }) => {
  if (!db) return { success: false, error: 'Database not initialized' };
  try {
    const deleteStmt = db.prepare(`DELETE FROM ${table}`);
    const insertStmt = db.prepare(`INSERT INTO ${table} (id, data) VALUES (?, ?)`);
    
    const transaction = db.transaction((items) => {
      deleteStmt.run();
      for (const item of items) {
        insertStmt.run(item.id, JSON.stringify(item));
      }
    });
    
    transaction(items);
    return { success: true };
  } catch (err) {
    console.error('SQLite Save Error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-load', (event, table) => {
  if (!db) return [];
  try {
    const rows = db.prepare(`SELECT data FROM ${table}`).all();
    return rows.map(r => JSON.parse(r.data));
  } catch (err) {
    console.error('SQLite Load Error:', err);
    return [];
  }
});

ipcMain.handle('save-settings', (event, settings) => {
  if (!db) return false;
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  stmt.run('app_config', JSON.stringify(settings));
  return true;
});

ipcMain.handle('load-settings', () => {
  if (!db) return null;
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('app_config');
  return row ? JSON.parse(row.value) : null;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
