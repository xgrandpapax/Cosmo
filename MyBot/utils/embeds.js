
const { EmbedBuilder } = require('discord.js');
function success(text){ return new EmbedBuilder().setDescription(`✅ ${text}`).setColor('#57F287'); }
function error(text){ return new EmbedBuilder().setDescription(`❌ ${text}`).setColor('#ED4245'); }
function info(text){ return new EmbedBuilder().setDescription(text).setColor('#5865F2'); }
function log(title, desc){ return new EmbedBuilder().setTitle(title).setDescription(desc).setColor('#2F3136').setTimestamp(); }
module.exports = { success, error, info, log };
