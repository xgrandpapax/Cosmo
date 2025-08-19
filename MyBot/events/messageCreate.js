
const storage = require('../utils/storage');
const { error } = require('../utils/embeds');
module.exports = async (client, message) => {
  if (!message.guild || message.author.bot) return;
  const g = storage.loadGuild(message.guild.id);
  const prefix = g.prefix || require('../config.json').defaultPrefix;
  if (!message.content.startsWith(prefix)) return;

  // fake-invite detection: delete invite links posted by normal users and log
  try {
    const txt = message.content || '';
    const inviteRegex = /(discord\.gg\/|discord\.com\/invite\/|discordapp\.com\/invite\/)/i;
    if (inviteRegex.test(txt)) {
      const member = message.member;
      if (!member.permissions.has('ManageGuild')) {
        // delete and log to modlog if configured
        await message.delete().catch(()=>{});
        const g2 = storage.loadGuild(message.guild.id);
        const chId = g2.channels.modlog || g2.channels.log;
        if (chId) {
          const ch = message.guild.channels.cache.get(chId);
          if (ch) ch.send({ content: `🚫 Deleted invite link from ${message.author.tag} in ${message.channel}` }).catch(()=>{});
        }
        return;
      }
    }
  } catch (e) { console.warn('invite delete check error', e); }

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const cmdName = args.shift().toLowerCase();
  const cmd = client.prefixCommands.get(cmdName);
  if (!cmd) return;
  if (cmd.perms && cmd.perms.length) {
    const member = await message.guild.members.fetch(message.author.id).catch(()=>null);
    const ok = cmd.perms.some(p => member?.permissions.has(p));
    if (!ok) return message.reply({ embeds: [error("You don't have permission to use this command.")] });
  }
  try { await cmd.execute(client, message, args, { prefix, g }); } catch (e) { console.error(e); message.reply({ embeds: [error('Command failed to execute.')] }); }
};
