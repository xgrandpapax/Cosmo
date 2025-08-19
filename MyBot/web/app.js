
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const path = require('path');
const fs = require('fs');
const config = require('../config.json');
const storage = require('../utils/storage');

const SCOPES = ['identify','guilds','guilds.join','email'];

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new DiscordStrategy({
  clientID: config.dashboard.clientID,
  clientSecret: config.dashboard.clientSecret,
  callbackURL: config.dashboard.callbackURL,
  scope: SCOPES
}, function(accessToken, refreshToken, profile, done) {
  // profile contains user info and guilds
  process.nextTick(function() { return done(null, profile); });
}));

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use('/static', express.static(path.join(__dirname, 'static')));
app.use(session({ secret: config.dashboard.sessionSecret || 'change_me', resave: false, saveUninitialized: false }));
app.use(passport.initialize());
app.use(passport.session());

function ensureAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect('/login');
}

app.get('/', (req, res) => {
  res.render('index', { user: req.user });
});

app.get('/login', passport.authenticate('discord'));

app.get('/auth/discord/callback',
  passport.authenticate('discord', { failureRedirect: '/' }), (req, res) => { res.redirect('/dashboard'); });

app.get('/logout', (req, res) => { req.logout(() => {}); res.redirect('/'); });

// Dashboard list of guilds the user manages
app.get('/dashboard', ensureAuth, (req, res) => {
  const userGuilds = req.user.guilds || [];
  // filter guilds where user has MANAGE_GUILD permission (0x20)
  const managed = userGuilds.filter(g => (g.permissions & 0x20) === 0x20);
  res.render('dashboard', { user: req.user, guilds: managed });
});

// Guild settings page
app.get('/guild/:id', ensureAuth, (req, res) => {
  const gid = req.params.id;
  const userGuilds = req.user.guilds || [];
  const allowed = userGuilds.find(g => g.id === gid && (g.permissions & 0x20) === 0x20);
  if (!allowed) return res.status(403).send('Forbidden');
  const gconf = storage.loadGuild(gid);
  res.render('guild', { user: req.user, guild: allowed, conf: gconf });
});

// Save guild settings (simple JSON body via form)
app.post('/guild/:id/save', ensureAuth, express.urlencoded({ extended: true }), (req, res) => {
  const gid = req.params.id;
  const userGuilds = req.user.guilds || [];
  const allowed = userGuilds.find(g => g.id === gid && (g.permissions & 0x20) === 0x20);
  if (!allowed) return res.status(403).send('Forbidden');
  const gconf = storage.loadGuild(gid);
  gconf.prefix = req.body.prefix || gconf.prefix;
  gconf.channels = gconf.channels || {};
  gconf.channels.welcome = req.body.welcomeChannel || gconf.channels.welcome;
  gconf.channels.goodbye = req.body.goodbyeChannel || gconf.channels.goodbye;
  gconf.channels.log = req.body.logChannel || gconf.channels.log;
  gconf.welcome = gconf.welcome || {};
  gconf.welcome.text = req.body.welcomeText || gconf.welcome.text;
  storage.saveGuild(gid, gconf);
  res.redirect(`/guild/${gid}`);
});

// Basic healthcheck
app.get('/health', (req, res) => res.send('OK'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Dashboard running on port ${PORT}`));

module.exports = app;
