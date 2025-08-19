
Dyno Premium Multi - No Mongo (Per-guild JSON + Backups)
- Place token in config.json
- npm install
- node index.js
Features:
- Per-guild JSON at data/guilds/{guildId}.json
- Automatic backups every backupIntervalMins (default 10) with retention (default 50)
- Moderation, logging, invites, welcome cards, tags, fun commands


Dashboard:
- Configure `config.json` dashboard.clientID, clientSecret, callbackURL, and sessionSecret.
- Run `node web/app.js` or use a process manager.
- For public access, host on a VPS and set callback URL in Discord Developer Portal.

Remote backups:
- Configure remoteBackup in config.json (S3-compatible) and ensure aws-sdk credentials are set.
