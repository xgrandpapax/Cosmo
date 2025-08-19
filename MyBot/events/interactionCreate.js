
const storage = require('../utils/storage');
const { success, info, error } = require('../utils/embeds');
const { PermissionsBitField } = require('discord.js');

function parseDurationToMs(str) {
  const m = /^(\d+)(s|m|h|d)$/.exec(str || '');
  if (!m) return null;
  const n = parseInt(m[1],10);
  const unit = m[2];
  const multiplier = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit];
  return n * multiplier;
}

module.exports = async (client, interaction) => {
  if (!interaction.isChatInputCommand()) return;
  try {
    const name = interaction.commandName;
    // Provide a simple dispatcher; grouped commands are registered per-guild in ready event.
    if (name === 'ping') {
      const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
      const latency = sent.createdTimestamp - interaction.createdTimestamp;
      return interaction.editReply(`🏓 Pong! Latency: ${latency}ms`);
    }

    if (name === 'mod') {
      const sub = interaction.options.getSubcommand();
      const target = interaction.options.getMember('user');
      const reason = interaction.options.getString('reason') || 'No reason';
      if (!target) return interaction.reply({ embeds: [error('Member not found.')], ephemeral: true });
      // check perms based on subcommand
      if (sub === 'ban') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.BanMembers)) return interaction.reply({ embeds: [error('You need Ban Members permission.')], ephemeral: true });
        await target.ban({ reason }).catch(()=>null);
        return interaction.reply({ embeds: [success(`Banned ${target.user.tag}. Reason: ${reason}`)] });
      }
      if (sub === 'kick') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.KickMembers)) return interaction.reply({ embeds: [error('You need Kick Members permission.')], ephemeral: true });
        await target.kick(reason).catch(()=>null);
        return interaction.reply({ embeds: [success(`Kicked ${target.user.tag}. Reason: ${reason}`)] });
      }
      if (sub === 'softban') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.BanMembers)) return interaction.reply({ embeds: [error('You need Ban Members permission.')], ephemeral: true });
        await target.ban({ days:1, reason }).catch(()=>null);
        await interaction.guild.members.unban(target.id).catch(()=>null);
        return interaction.reply({ embeds: [success(`Softbanned ${target.user.tag}. Reason: ${reason}`)] });
      }
      if (sub === 'mute') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.ModerateMembers)) return interaction.reply({ embeds: [error('You need Moderate Members permission.')], ephemeral: true });
        const dur = interaction.options.getString('duration');
        const ms = parseDurationToMs(dur) || (10*60*1000);
        await target.timeout(ms, reason).catch(()=>null);
        return interaction.reply({ embeds: [success(`Muted ${target.user.tag} for ${dur || '10m'}.`)] });
      }
      if (sub === 'unmute') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.ModerateMembers)) return interaction.reply({ embeds: [error('You need Moderate Members permission.')], ephemeral: true });
        await target.timeout(null).catch(()=>null);
        return interaction.reply({ embeds: [success(`Unmuted ${target.user.tag}.`)] });
      }
      if (sub === 'warn') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.ModerateMembers)) return interaction.reply({ embeds: [error('You need Moderate Members permission.')], ephemeral: true });
        const gid = interaction.guildId; const g = storage.loadGuild(gid);
        g.warnings[target.id] = g.warnings[target.id] || [];
        g.warnings[target.id].push({ moderatorId: interaction.user.id, reason, timestamp: Date.now() });
        storage.saveGuild(gid, g);
        return interaction.reply({ embeds: [success(`Warned ${target.user.tag}. Reason: ${reason}`)] });
      }
      return interaction.reply({ content: 'Unknown mod subcommand', ephemeral: true });
    }

    if (name === 'tag') {
      const action = interaction.options.getSubcommand();
      const gid = interaction.guildId; const g = storage.loadGuild(gid); g.tags = g.tags || {};
      if (action === 'add') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.ManageGuild)) return interaction.reply({ embeds: [error('Manage Server only.')], ephemeral: true });
        const name = interaction.options.getString('name'); const content = interaction.options.getString('content');
        g.tags[name.toLowerCase()] = content; storage.saveGuild(gid, g);
        return interaction.reply({ embeds: [success(`Tag ${name} saved.`)], ephemeral: true });
      }
      if (action === 'get') {
        const name = interaction.options.getString('name'); const val = g.tags[name.toLowerCase()];
        if (!val) return interaction.reply({ embeds: [error('Tag not found.')], ephemeral: true });
        return interaction.reply({ content: val });
      }
      if (action === 'remove') {
        if (!interaction.memberPermissions.has(PermissionsBitField.Flags.ManageGuild)) return interaction.reply({ embeds: [error('Manage Server only.')], ephemeral: true });
        const name = interaction.options.getString('name'); delete g.tags[name.toLowerCase()]; storage.saveGuild(gid, g);
        return interaction.reply({ embeds: [success('Tag removed.')], ephemeral: true });
      }
      if (action === 'list') {
        const names = Object.keys(g.tags||{});
        return interaction.reply({ content: names.length?names.join('\n'):'No tags yet.', ephemeral: true });
      }
    }

    // welcome module (slash grouping handled at registration)
    if (name === 'welcome') {
      const action = interaction.options.getSubcommand();
      const gid = interaction.guildId; const g = storage.loadGuild(gid);
      if (action === 'set') {
        const text = interaction.options.getString('text'); g.welcome.text = text; storage.saveGuild(gid, g);
        return interaction.reply({ embeds: [success('Welcome text updated.')], ephemeral: true });
      }
      if (action === 'image') {
        const on = interaction.options.getBoolean('on'); g.welcome.image = !!on; storage.saveGuild(gid, g);
        return interaction.reply({ embeds: [success(`Welcome image ${on?'enabled':'disabled'}.`)], ephemeral: true });
      }
      if (action === 'preview') {
        const text = (g.welcome.text||'Welcome {user}').replace('{user}', `<@${interaction.user.id}>`).replace('{server}', interaction.guild.name).replace('{membercount}', interaction.guild.memberCount);
        return interaction.reply({ content: text, ephemeral: true });
      }
    }

    return interaction.reply({ content: 'Command processed.', ephemeral: true });
  } catch (e) {
    console.error('Interaction handler error', e);
    try { await interaction.reply({ content: '❌ Error running command.', ephemeral: true }); } catch {}
  }
};
