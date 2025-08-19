
module.exports = async (client, invite) => {
  try {
    const map = client.invites.get(invite.guild.id) || new Map();
    map.delete(invite.code);
    client.invites.set(invite.guild.id, map);
  } catch {}
};
