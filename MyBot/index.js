
const { Client, GatewayIntentBits, Collection, Partials, REST, Routes, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
const storage = require('./utils/storage');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildInvites
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

client.prefixCommands = new Collection();
client.slashCommands = new Collection();
client.invites = new Map();

// load prefix commands (we will place commands similarly as earlier)
function loadPrefixCommands() {
  const base = path.join(__dirname, 'commands');
  if (!fs.existsSync(base)) return;
  const cats = fs.readdirSync(base);
  for (const cat of cats) {
    const dir = path.join(base, cat);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter(f=>f.endsWith('.js'));
    for (const file of files) {
      const cmd = require(path.join(dir, file));
      if (cmd.name) {
        client.prefixCommands.set(cmd.name, cmd);
        if (cmd.aliases) for (const a of cmd.aliases) client.prefixCommands.set(a, cmd);
        if (cmd.slash) client.slashCommands.set(cmd.name, cmd);
      }
    }
  }
}
loadPrefixCommands();

// load events
function loadEvents() {
  const evDir = path.join(__dirname, 'events');
  if (!fs.existsSync(evDir)) return;
  const files = fs.readdirSync(evDir).filter(f=>f.endsWith('.js'));
  for (const file of files) {
    const ev = require(path.join(evDir, file));
    const name = file.split('.js')[0];
    client.on(name, ev.bind(null, client));
  }
}
loadEvents();

// register minimal slash commands (expanded registration happens in event file)
const rest = new REST({ version: '10' }).setToken(config.token);
async function registerSlash() {
  try {
    const defs = [
      { name: 'ping', description: 'Check latency' },
      { name: 'setprefix', description: 'Set server prefix', options: [{ name: 'prefix', description: 'New prefix', type: 3, required: true }] },
      { name: 'invites', description: 'Invite leaderboard' }
    ];
    await rest.put(Routes.applicationCommands((await (await client.application.fetch()).id)), { body: defs });
    console.log('Registered base slash commands');
  } catch (e) { console.error('Slash register failed', e); }
}

client.on('ready', async ()=>{
  console.log('Ready', client.user.tag);
  // rotating presence
  setInterval(()=>{
    const guilds = client.guilds.cache.size;
    const members = client.guilds.cache.reduce((s,g)=> s + (g.memberCount || 0), 0);
    const msgs = [`Watching ${guilds} servers`, `Helping ${members} members`, `Use ${config.defaultPrefix}help`];
    client.user.setActivity(msgs[Math.floor(Math.random()*msgs.length)], { type: ActivityType.Watching });
  }, 20_000);

  // cache invites
  for (const [id, guild] of client.guilds.cache) {
    try {
      const invites = await guild.invites.fetch();
      client.invites.set(id, new Map(invites.map(i => [i.code, i.uses ?? 0])));
    } catch (e) {
      client.invites.set(id, new Map());
    }
  }

  // schedule backups
  const mins = config.backupIntervalMins || 10;
  setInterval(()=>{
    try {
      const dest = storage.backupAll();
      if (dest) console.log('Backed up guild configs to', dest);
    } catch (e) { console.error('backup tick error', e); }
  }, (mins * 60 * 1000));

  await registerSlash();
});

// ensure guild file created on join
client.on('guildCreate', guild => {
  try { storage.loadGuild(guild.id); } catch(e){ console.error('guildCreate storage error', e); }
});

client.login(config.token);
