
const fs = require('fs');
const path = require('path');
const config = require('../config.json');

const GUILDS_DIR = path.join(__dirname, '..', 'data', 'guilds');
const BACKUP_DIR = path.join(__dirname, '..', 'data', 'backups');

if (!fs.existsSync(GUILDS_DIR)) fs.mkdirSync(GUILDS_DIR, { recursive: true });
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

function defaultGuildData(gid) {
  return {
    id: gid,
    prefix: config.defaultPrefix || '!',
    channels: { log: null, modlog: null, welcome: null, goodbye: null },
    welcome: { text: "Welcome {user} to {server}! You are member #{membercount}", image: true },
    goodbye: { text: "Goodbye {user}! We now have {membercount} members.", image: true },
    warnings: {},
    invites: {},
    tags: {}
  };
}

function guildPath(gid) {
  return path.join(GUILDS_DIR, `${gid}.json`);
}

function loadGuild(gid) {
  try {
    const p = guildPath(gid);
    if (!fs.existsSync(p)) {
      const d = defaultGuildData(gid);
      fs.writeFileSync(p, JSON.stringify(d, null, 2));
      return d;
    }
    const raw = fs.readFileSync(p, 'utf8');
    try {
      return JSON.parse(raw);
    } catch (e) {
      // try restore from backup
      const restored = restoreFromBackup(gid);
      if (restored) return restored;
      // if not restorable, reset to default
      const d = defaultGuildData(gid);
      fs.writeFileSync(p, JSON.stringify(d, null, 2));
      return d;
    }
  } catch (e) {
    console.error('loadGuild error', e);
    const d = defaultGuildData(gid);
    try { fs.writeFileSync(guildPath(gid), JSON.stringify(d, null, 2)); } catch {}
    return d;
  }
}

function saveGuild(gid, data) {
  try {
    fs.writeFileSync(guildPath(gid), JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('saveGuild error', e);
  }
}

// Backup all guilds into a timestamped folder
function backupAll() {
  try {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const dest = path.join(BACKUP_DIR, ts);
    fs.mkdirSync(dest, { recursive: true });
    const files = fs.readdirSync(GUILDS_DIR).filter(f => f.endsWith('.json'));
    for (const f of files) {
      const src = path.join(GUILDS_DIR, f);
      const dst = path.join(dest, f);
      fs.copyFileSync(src, dst);
    }
    // prune per-guild backups beyond retention
    pruneBackups(config.backupRetention || 50);
    return dest;
  } catch (e) {
    console.error('backupAll error', e);
    return null;
  }
}

function listBackups() {
  try {
    return fs.readdirSync(BACKUP_DIR).sort();
  } catch { return []; }
}

// For a given guild, restore most recent backup file
function restoreFromBackup(gid) {
  try {
    const backups = listBackups().reverse(); // newest first
    const filename = `${gid}.json`;
    for (const b of backups) {
      const p = path.join(BACKUP_DIR, b, filename);
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf8');
        const data = JSON.parse(raw);
        fs.writeFileSync(guildPath(gid), JSON.stringify(data, null, 2));
        return data;
      }
    }
  } catch (e) {
    console.error('restoreFromBackup error', e);
  }
  return null;
}

// prune backups keeping only latest N backups with respect to retention per guild (retain config.backupRetention folders)
function pruneBackups(retention) {
  try {
    const backups = listBackups(); // ascending
    if (backups.length <= retention) return;
    const toRemove = backups.slice(0, backups.length - retention);
    for (const b of toRemove) {
      const p = path.join(BACKUP_DIR, b);
      fs.rmSync(p, { recursive: true, force: true });
    }
  } catch (e) {
    console.error('pruneBackups error', e);
  }
}

module.exports = { loadGuild, saveGuild, backupAll, restoreFromBackup, guildPath };
