
module.exports = async (client, invite) => {
  try {
    const map = client.invites.get(invite.guild.id) || new Map();
    map.set(invite.code, invite.uses ?? 0);
    client.invites.set(invite.guild.id, map);
  } catch {}
};
