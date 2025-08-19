
const { REST, Routes, ApplicationCommandType, ApplicationCommandOptionType } = require('discord.js');
const config = require('../config.json');
module.exports = async (client) => {
  console.log('Ready event fired —', client.user.tag);
  // register grouped per-guild slash commands for immediate availability
  const rest = new REST({ version: '10' }).setToken(config.token);

  const modGroup = {
    name: 'mod', description: 'Moderation commands', options: [
      { name: 'ban', type: ApplicationCommandOptionType.Subcommand, description: 'Ban a user', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }, { name: 'reason', type: ApplicationCommandOptionType.String, required: false }] },
      { name: 'kick', type: ApplicationCommandOptionType.Subcommand, description: 'Kick a user', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }, { name: 'reason', type: ApplicationCommandOptionType.String, required: false }] },
      { name: 'softban', type: ApplicationCommandOptionType.Subcommand, description: 'Softban a user', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }, { name: 'reason', type: ApplicationCommandOptionType.String, required: false }] },
      { name: 'mute', type: ApplicationCommandOptionType.Subcommand, description: 'Timeout a user', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }, { name: 'duration', type: ApplicationCommandOptionType.String, required: false }, { name: 'reason', type: ApplicationCommandOptionType.String, required: false }] },
      { name: 'unmute', type: ApplicationCommandOptionType.Subcommand, description: 'Remove timeout', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }] },
      { name: 'warn', type: ApplicationCommandOptionType.Subcommand, description: 'Warn user', options: [{ name: 'user', type: ApplicationCommandOptionType.User, required: true }, { name: 'reason', type: ApplicationCommandOptionType.String, required: false }] }
    ]
  };

  const tagGroup = {
    name: 'tag', description: 'Tag commands', options: [
      { name: 'add', type: ApplicationCommandOptionType.Subcommand, description: 'Add tag', options: [{ name: 'name', type: ApplicationCommandOptionType.String, required: true }, { name: 'content', type: ApplicationCommandOptionType.String, required: true }] },
      { name: 'get', type: ApplicationCommandOptionType.Subcommand, description: 'Get tag', options: [{ name: 'name', type: ApplicationCommandOptionType.String, required: true }] },
      { name: 'remove', type: ApplicationCommandOptionType.Subcommand, description: 'Remove tag', options: [{ name: 'name', type: ApplicationCommandOptionType.String, required: true }] },
      { name: 'list', type: ApplicationCommandOptionType.Subcommand, description: 'List tags' }
    ]
  };

  const welcomeCmd = {
    name: 'welcome', description: 'Welcome settings', options: [
      { name: 'set', type: ApplicationCommandOptionType.Subcommand, description: 'Set welcome text', options: [{ name: 'text', type: ApplicationCommandOptionType.String, required: true }] },
      { name: 'image', type: ApplicationCommandOptionType.Subcommand, description: 'Enable/disable image', options: [{ name: 'on', type: ApplicationCommandOptionType.Boolean, required: true }] },
      { name: 'preview', type: ApplicationCommandOptionType.Subcommand, description: 'Preview welcome' }
    ]
  };

  const defs = [
    { name: 'ping', description: 'Check latency' },
    modGroup,
    tagGroup,
    welcomeCmd,
    { name: 'invites', description: 'Invite leaderboard' }
  ];

  // register per-guild for faster availability
  for (const [id] of client.guilds.cache) {
    try {
      await rest.put(Routes.applicationGuildCommands((await client.application.fetch()).id, id), { body: defs });
      console.log('Registered guild commands for', id);
    } catch (e) { console.warn('Failed to register guild cmds for', id, e?.message || e); }
  }
};
