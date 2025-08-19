
const { error, success } = require('../../utils/embeds');
module.exports = {
  name: 'softban',
  perms: ['BanMembers'],
  async execute(client, message, args) {
    const member = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(()=>null);
    if (!member) return message.reply({ embeds: [error('Mention a user or provide an ID.')] });
    const days = parseInt(args[1], 10) || 1;
    const reason = args.slice(2).join(' ') || 'Softban';
    try {
      await member.ban({ days, reason }).catch(()=>null);
      await message.guild.members.unban(member.id).catch(()=>null);
      message.reply({ embeds: [success(`Softbanned ${member.user.tag}. Reason: ${reason}`)] });
    } catch (e) {
      message.reply({ embeds: [error('Failed to softban.')] });
    }
  }
};
