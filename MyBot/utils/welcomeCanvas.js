
const { createCanvas, loadImage } = require('canvas');
const path = require('path');

async function makeWelcomeCard(member, text) {
  const width = 1000, height = 350;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  try {
    const bgPath = path.join(__dirname, '..', 'assets', 'backgrounds', 'bg1.png');
    const bg = await loadImage(bgPath).catch(()=>null);
    if (bg) ctx.drawImage(bg, 0, 0, width, height);
    else { ctx.fillStyle = '#0f1724'; ctx.fillRect(0,0,width,height); }
  } catch { ctx.fillStyle = '#0f1724'; ctx.fillRect(0,0,width,height); }

  ctx.beginPath();
  ctx.fillStyle = 'rgba(88,101,242,0.12)';
  ctx.arc(160, 175, 120, 0, Math.PI*2);
  ctx.fill();

  const avatarURL = member.user.displayAvatarURL({ extension: 'png', size: 256 });
  const avatar = await loadImage(avatarURL);
  ctx.save();
  ctx.beginPath();
  ctx.arc(160, 175, 100, 0, Math.PI*2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(avatar, 60, 75, 200, 200);
  ctx.restore();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 38px Sans';
  ctx.fillText(member.user.username, 300, 140);
  ctx.font = '24px Sans';
  ctx.fillStyle = '#b9bbbe';
  ctx.fillText(text, 300, 185);

  return canvas.toBuffer();
}

module.exports = { makeWelcomeCard };
