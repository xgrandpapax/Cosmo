
const storage = require('../utils/storage');
const { makeWelcomeCard } = require('../utils/welcomeCanvas');
module.exports = async (client, member) => {
  try {
    const newInvs = await member.guild.invites.fetch();
    const oldInvs = client.invites.get(member.guild.id) || new Map();
    const used = newInvs.find(inv => (inv.uses ?? 0) > (oldInvs.get(inv.code) ?? 0));
    client.invites.set(member.guild.id, new Map(newInvs.map(i=>[i.code, i.uses ?? 0])));
    const gid = member.guild.id;
    const g = storage.loadGuild(gid);
    if (used && used.inviter) {
      const inviterId = used.inviter.id;
      g.invites[inviterId] = (g.invites[inviterId]||0) + 1;
      storage.saveGuild(gid, g);
      const chId = g.channels.welcome;
      if (chId) {
        const ch = member.guild.channels.cache.get(chId);
        if (ch) {
          const text = (g.welcome?.text || "Welcome {user} to {server}! You are member #{membercount}")
            .replace('{user}', `<@${member.id}>`).replace('{server}', member.guild.name).replace('{membercount}', member.guild.memberCount);
          if (g.welcome?.image) {
            try {
              const buf = await makeWelcomeCard(member, `Invited by ${used.inviter.tag}`);
              await ch.send({ content: text, files: [{ attachment: buf, name: 'welcome.png' }] });
            } catch { await ch.send({ content: text }); }
          } else { await ch.send({ content: text }); }
        }
      }
    } else {
      // no invite used or vanity join
      const chId = g.channels.welcome;
      if (chId) {
        const ch = member.guild.channels.cache.get(chId);
        if (ch) {
          const text = (g.welcome?.text || "Welcome {user} to {server}! You are member #{membercount}")
            .replace('{user}', `<@${member.id}>`).replace('{server}', member.guild.name).replace('{membercount}', member.guild.memberCount);
          await ch.send({ content: text });
        }
      }
    }
  } catch (e) { console.warn('gma error', e); }
};
