const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

// Security: admin password from env only
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || null;
const ADMIN_PATH = (process.env.ADMIN_PATH || '/_admin').replace(/\/+$/, '');
const NODE_ENV = process.env.NODE_ENV || 'development';
const isDev = NODE_ENV === 'development';

if (!ADMIN_PASSWORD && !isDev) {
  console.error('FATAL: ADMIN_PASSWORD environment variable is required in production');
  process.exit(1);
}
if (!ADMIN_PASSWORD && isDev) {
  console.warn('WARN: ADMIN_PASSWORD not set, using fallback from db.json (dev only)');
}

// In-memory admin sessions
const adminTokens = new Map();

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Multer config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (file.fieldname === 'icon') {
      cb(null, path.join(__dirname, 'uploads', 'icons'));
    } else if (file.fieldname === 'appFile') {
      cb(null, path.join(__dirname, 'uploads', 'apps'));
    } else {
      cb(null, path.join(__dirname, 'uploads'));
    }
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }
});

// Security middleware
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.static(__dirname));

// Rate limiter for admin login
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Слишком много попыток. Попробуйте через 15 минут.' },
  standardHeaders: true,
  legacyHeaders: false
});

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// ==================== DB HELPERS ====================

function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { apps: [], users: [], reviews: [], submissions: [] };
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function formatFileSize(bytes) {
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return bytes + ' B';
}

function getAdminPassword() {
  if (ADMIN_PASSWORD) return ADMIN_PASSWORD;
  const db = readDb();
  return db.adminPassword || 'admin123';
}

// ==================== AUTH MIDDLEWARE ====================

function adminAuth(req, res, next) {
  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = auth.slice(7);
  if (!adminTokens.has(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // Touch token expiry (1h sliding)
  const entry = adminTokens.get(token);
  if (Date.now() - entry.created > 3600000) {
    adminTokens.delete(token);
    return res.status(401).json({ error: 'Token expired' });
  }
  entry.created = Date.now();
  next();
}

// ==================== PUBLIC API ====================

app.get('/api/apps', (req, res) => {
  const db = readDb();
  res.json(db.apps);
});

app.get('/api/apps/:id', (req, res) => {
  const db = readDb();
  const app = db.apps.find(a => a.id === req.params.id);
  if (!app) return res.status(404).json({ error: 'App not found' });
  res.json(app);
});

app.get('/api/categories', (req, res) => {
  res.json([
    { id: 'games', name: 'игры' },
    { id: 'social', name: 'социальные' },
    { id: 'entertainment', name: 'развлечения' },
    { id: 'productivity', name: 'продуктивность' },
    { id: 'utilities', name: 'инструменты' },
    { id: 'navigation', name: 'навигация' }
  ]);
});

// ==================== USER ACCOUNT API ====================

app.post('/api/register', (req, res) => {
  const db = readDb();
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  if (username.length < 2) return res.status(400).json({ error: 'Username too short' });
  if (password.length < 3) return res.status(400).json({ error: 'Password too short' });
  if (db.users.find(u => u.username === username)) return res.status(400).json({ error: 'Пользователь уже существует' });
  db.users.push({ username, password });
  writeDb(db);
  res.json({ success: true, username });
});

app.post('/api/login', (req, res) => {
  const db = readDb();
  const { username, password } = req.body;
  const user = db.users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ error: 'Неверное имя или пароль' });
  res.json({ success: true, username });
});

app.put('/api/account/password', (req, res) => {
  const db = readDb();
  const { username, oldPassword, newPassword } = req.body;
  const user = db.users.find(u => u.username === username && u.password === oldPassword);
  if (!user) return res.status(401).json({ error: 'Неверный пароль' });
  if (!newPassword || newPassword.length < 3) return res.status(400).json({ error: 'Новый пароль слишком короткий' });
  user.password = newPassword;
  writeDb(db);
  res.json({ success: true });
});

// ==================== REVIEWS API ====================

app.get('/api/reviews/:appId', (req, res) => {
  const db = readDb();
  const reviews = db.reviews.filter(r => r.appId === req.params.appId).sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(reviews);
});

app.post('/api/reviews', (req, res) => {
  const db = readDb();
  const { appId, username, rating, text } = req.body;
  if (!appId || !username || !rating || !text) return res.status(400).json({ error: 'All fields required' });
  if (rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
  if (!db.users.find(u => u.username === username)) return res.status(401).json({ error: 'Пользователь не найден' });
  const review = {
    id: uuidv4(),
    appId,
    username,
    rating: Math.round(rating),
    text,
    date: new Date().toISOString()
  };
  db.reviews.push(review);
  const appReviews = db.reviews.filter(r => r.appId === appId);
  const avg = appReviews.reduce((s, r) => s + r.rating, 0) / appReviews.length;
  const app = db.apps.find(a => a.id === appId);
  if (app) {
    app.rating = Math.round(avg * 10) / 10;
    app.ratingCount = appReviews.length;
  }
  writeDb(db);
  res.status(201).json(review);
});

// ==================== ADMIN API ====================

app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  const { password } = req.body;
  if (password !== getAdminPassword()) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  const token = generateToken();
  adminTokens.set(token, { created: Date.now() });
  // Clean old tokens
  for (const [t, e] of adminTokens) {
    if (Date.now() - e.created > 3600000) adminTokens.delete(t);
  }
  res.json({ success: true, token });
});

// ==================== ADMIN API (auth required) ====================

app.put('/api/admin/password', adminAuth, (req, res) => {
  if (ADMIN_PASSWORD) {
    return res.status(400).json({ error: 'Password change disabled when ADMIN_PASSWORD env is set. Update the env variable instead.' });
  }
  const db = readDb();
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }
  db.adminPassword = newPassword;
  writeDb(db);
  res.json({ success: true });
});

app.post('/api/apps', adminAuth, upload.fields([{ name: 'icon', maxCount: 1 }, { name: 'appFile', maxCount: 1 }]), (req, res) => {
  const db = readDb();
  const { name, publisher, category, version, ageRating, description, price } = req.body;
  if (!name) return res.status(400).json({ error: 'App name is required' });

  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
  if (db.apps.find(a => a.id === id)) {
    return res.status(400).json({ error: 'App with this name already exists' });
  }

  const iconFile = req.files && req.files['icon'] ? req.files['icon'][0] : null;
  const appFile = req.files && req.files['appFile'] ? req.files['appFile'][0] : null;

  const newApp = {
    id: id,
    name: name,
    publisher: publisher || 'Unknown',
    category: category || 'utilities',
    rating: 0,
    ratingCount: 0,
    size: appFile ? formatFileSize(appFile.size) : '0 MB',
    originalFileName: appFile ? appFile.originalname : '',
    version: version || '1.0.0',
    ageRating: ageRating || '3+',
    description: description || '',
    price: price || 'free',
    iconSrc: iconFile ? 'uploads/icons/' + iconFile.filename : '',
    appFile: appFile ? 'uploads/apps/' + appFile.filename : '',
    screenshots: 0,
    accent: 'accent-blue',
    createdAt: new Date().toISOString()
  };

  db.apps.push(newApp);
  writeDb(db);
  res.status(201).json(newApp);
});

app.put('/api/apps/:id', adminAuth, upload.fields([{ name: 'icon', maxCount: 1 }, { name: 'appFile', maxCount: 1 }]), (req, res) => {
  const db = readDb();
  const idx = db.apps.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'App not found' });

  const existing = db.apps[idx];
  const { name, publisher, category, version, ageRating, description, price } = req.body;

  const iconFile = req.files && req.files['icon'] ? req.files['icon'][0] : null;
  const appFile = req.files && req.files['appFile'] ? req.files['appFile'][0] : null;

  if (iconFile) existing.iconSrc = 'uploads/icons/' + iconFile.filename;
  if (appFile) {
    existing.appFile = 'uploads/apps/' + appFile.filename;
    existing.size = formatFileSize(appFile.size);
    existing.originalFileName = appFile.originalname;
  }
  if (name) existing.name = name;
  if (publisher) existing.publisher = publisher;
  if (category) existing.category = category;
  if (version) existing.version = version;
  if (ageRating) existing.ageRating = ageRating;
  if (description !== undefined) existing.description = description;
  if (price !== undefined) existing.price = price;

  db.apps[idx] = existing;
  writeDb(db);
  res.json(existing);
});

app.delete('/api/apps/:id', adminAuth, (req, res) => {
  const db = readDb();
  const idx = db.apps.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'App not found' });

  const app = db.apps[idx];
  if (app.iconSrc) {
    const iconPath = path.join(__dirname, app.iconSrc);
    if (fs.existsSync(iconPath)) fs.unlinkSync(iconPath);
  }
  if (app.appFile) {
    const filePath = path.join(__dirname, app.appFile);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  db.apps.splice(idx, 1);
  writeDb(db);
  res.json({ success: true });
});

// ==================== SUBMISSIONS API ====================

app.post('/api/submissions', upload.fields([{ name: 'icon', maxCount: 1 }, { name: 'appFile', maxCount: 1 }]), (req, res) => {
  const db = readDb();
  const { name, publisher, category, version, ageRating, description, price, submitter } = req.body;
  if (!name) return res.status(400).json({ error: 'Название обязательно' });

  const iconFile = req.files && req.files['icon'] ? req.files['icon'][0] : null;
  const appFile = req.files && req.files['appFile'] ? req.files['appFile'][0] : null;

  const submission = {
    id: uuidv4(),
    name,
    publisher: publisher || '',
    category: category || 'utilities',
    version: version || '1.0.0',
    ageRating: ageRating || '3+',
    description: description || '',
    price: price || 'free',
    iconSrc: iconFile ? 'uploads/icons/' + iconFile.filename : '',
    appFile: appFile ? 'uploads/apps/' + appFile.filename : '',
    originalFileName: appFile ? appFile.originalname : '',
    size: appFile ? formatFileSize(appFile.size) : '',
    submitter: submitter || '',
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.submissions.push(submission);
  writeDb(db);
  res.status(201).json(submission);
});

app.get('/api/submissions', adminAuth, (req, res) => {
  const db = readDb();
  res.json(db.submissions);
});

app.put('/api/submissions/:id', adminAuth, (req, res) => {
  const db = readDb();
  const idx = db.submissions.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Заявка не найдена' });

  const { action } = req.body;
  if (action === 'approve') {
    const sub = db.submissions[idx];
    const appId = sub.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
    const newApp = {
      id: appId,
      name: sub.name,
      publisher: sub.publisher || 'Unknown',
      category: sub.category || 'utilities',
      rating: 0,
      ratingCount: 0,
      size: sub.size || '0 MB',
      originalFileName: sub.originalFileName || '',
      version: sub.version || '1.0.0',
      ageRating: sub.ageRating || '3+',
      description: sub.description || '',
      price: sub.price || 'free',
      iconSrc: sub.iconSrc || '',
      appFile: sub.appFile || '',
      screenshots: 0,
      accent: 'accent-blue',
      createdAt: new Date().toISOString()
    };
    db.apps.push(newApp);
    db.submissions[idx].status = 'approved';
    writeDb(db);
    return res.json({ success: true, app: newApp });
  }

  if (action === 'reject') {
    db.submissions[idx].status = 'rejected';
    writeDb(db);
    return res.json({ success: true });
  }

  res.status(400).json({ error: 'Invalid action' });
});

// ==================== ADMIN PAGE ROUTE ====================

app.get(ADMIN_PATH, (req, res) => {
  let html = fs.readFileSync(path.join(__dirname, 'admin.html'), 'utf-8');
  // Pass admin path to client so fetch calls use the same origin
  html = html.replace('</head>', '<script>var ADMIN_PATH=' + JSON.stringify(ADMIN_PATH) + ';</script></head>');
  res.send(html);
});

// Also serve admin page at /admin for compatibility (redirect)
if (ADMIN_PATH !== '/admin') {
  app.get('/admin', (req, res) => {
    res.redirect(301, ADMIN_PATH);
  });
}

// ==================== START ====================

app.listen(PORT, '0.0.0.0', () => {
  console.log('mStore server running at http://localhost:' + PORT);
  console.log('Admin panel: http://localhost:' + PORT + ADMIN_PATH);
  console.log('Mode: ' + (ADMIN_PASSWORD ? 'production (env password)' : 'development (db.json password)'));
  const os = require('os');
  const ifaces = os.networkInterfaces();
  Object.keys(ifaces).forEach(ifname => {
    ifaces[ifname].forEach(iface => {
      if (iface.family === 'IPv4' && !iface.internal) {
        console.log('Network: http://' + iface.address + ':' + PORT);
        console.log('Admin:   http://' + iface.address + ':' + PORT + ADMIN_PATH);
      }
    });
  });
});
