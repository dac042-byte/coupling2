const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

// Database setup
const db = new sqlite3.Database('./coupling.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initDatabase();
  }
});

// Initialize database tables
function initDatabase() {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    university TEXT NOT NULL,
    user_type TEXT NOT NULL,
    bio TEXT,
    skills TEXT,
    equity_offer INTEGER,
    rating REAL DEFAULT 0,
    profile_image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS swipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    swiped_user_id INTEGER NOT NULL,
    direction TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (swiped_user_id) REFERENCES users(id),
    UNIQUE(user_id, swiped_user_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL,
    user2_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user1_id) REFERENCES users(id),
    FOREIGN KEY (user2_id) REFERENCES users(id),
    UNIQUE(user1_id, user2_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_id) REFERENCES matches(id),
    FOREIGN KEY (sender_id) REFERENCES users(id)
  )`);
}

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'coupling-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Auth middleware
function requireAuth(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.redirect('/signin.html');
  }
}

// Routes
app.get('/', (req, res) => {
  if (req.session.userId) {
    res.redirect('/app.html');
  } else {
    res.redirect('/signin.html');
  }
});

// Sign up
app.post('/api/signup', async (req, res) => {
  const { email, password, name, country, university, userType, bio, skills, equityOffer } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      `INSERT INTO users (email, password, name, country, university, user_type, bio, skills, equity_offer)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [email, hashedPassword, name, country, university, userType, bio || '', skills || '', equityOffer || 0],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }

        req.session.userId = this.lastID;
        res.json({ success: true, userId: this.lastID });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Sign in
app.post('/api/signin', (req, res) => {
  const { email, password } = req.body;

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    req.session.userId = user.id;
    res.json({ success: true, userId: user.id });
  });
});

// Sign out
app.post('/api/signout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Get current user
app.get('/api/user', requireAuth, (req, res) => {
  db.get('SELECT id, email, name, country, university, user_type, bio, skills, equity_offer, rating FROM users WHERE id = ?',
    [req.session.userId],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    }
  );
});

// Get potential matches (users to swipe on)
app.get('/api/potential-matches', requireAuth, (req, res) => {
  const userId = req.session.userId;

  // Get users that haven't been swiped on yet
  const query = `
    SELECT u.id, u.name, u.country, u.university, u.user_type, u.bio, u.skills, u.equity_offer, u.rating
    FROM users u
    WHERE u.id != ?
    AND u.id NOT IN (
      SELECT swiped_user_id FROM swipes WHERE user_id = ?
    )
    ORDER BY RANDOM()
    LIMIT 20
  `;

  db.all(query, [userId, userId], (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(users);
  });
});

// Swipe action
app.post('/api/swipe', requireAuth, (req, res) => {
  const { swipedUserId, direction } = req.body;
  const userId = req.session.userId;

  db.run(
    'INSERT INTO swipes (user_id, swiped_user_id, direction) VALUES (?, ?, ?)',
    [userId, swipedUserId, direction],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // If it's a right swipe, check for mutual match
      if (direction === 'right') {
        db.get(
          'SELECT * FROM swipes WHERE user_id = ? AND swiped_user_id = ? AND direction = ?',
          [swipedUserId, userId, 'right'],
          (err, match) => {
            if (match) {
              // Create a match
              const user1 = Math.min(userId, swipedUserId);
              const user2 = Math.max(userId, swipedUserId);

              db.run(
                'INSERT OR IGNORE INTO matches (user1_id, user2_id) VALUES (?, ?)',
                [user1, user2],
                function(err) {
                  if (err) {
                    return res.json({ success: true, matched: false });
                  }
                  res.json({ success: true, matched: true, matchId: this.lastID });
                }
              );
            } else {
              res.json({ success: true, matched: false });
            }
          }
        );
      } else {
        res.json({ success: true, matched: false });
      }
    }
  );
});

// Get matches
app.get('/api/matches', requireAuth, (req, res) => {
  const userId = req.session.userId;

  const query = `
    SELECT m.id as match_id,
           u.id, u.name, u.country, u.university, u.user_type, u.bio, u.skills, u.rating,
           (SELECT message FROM messages WHERE match_id = m.id ORDER BY created_at DESC LIMIT 1) as last_message,
           (SELECT created_at FROM messages WHERE match_id = m.id ORDER BY created_at DESC LIMIT 1) as last_message_time
    FROM matches m
    JOIN users u ON (u.id = m.user1_id OR u.id = m.user2_id) AND u.id != ?
    WHERE m.user1_id = ? OR m.user2_id = ?
    ORDER BY m.created_at DESC
  `;

  db.all(query, [userId, userId, userId], (err, matches) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(matches);
  });
});

// Get messages for a match
app.get('/api/messages/:matchId', requireAuth, (req, res) => {
  const matchId = req.params.matchId;
  const userId = req.session.userId;

  // Verify user is part of this match
  db.get(
    'SELECT * FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
    [matchId, userId, userId],
    (err, match) => {
      if (err || !match) {
        return res.status(403).json({ error: 'Access denied' });
      }

      db.all(
        `SELECT m.*, u.name as sender_name
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE m.match_id = ?
         ORDER BY m.created_at ASC`,
        [matchId],
        (err, messages) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          res.json(messages);
        }
      );
    }
  );
});

// Send message
app.post('/api/messages', requireAuth, (req, res) => {
  const { matchId, message } = req.body;
  const userId = req.session.userId;

  // Verify user is part of this match
  db.get(
    'SELECT * FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
    [matchId, userId, userId],
    (err, match) => {
      if (err || !match) {
        return res.status(403).json({ error: 'Access denied' });
      }

      db.run(
        'INSERT INTO messages (match_id, sender_id, message) VALUES (?, ?, ?)',
        [matchId, userId, message],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          const messageData = {
            id: this.lastID,
            match_id: matchId,
            sender_id: userId,
            message: message,
            created_at: new Date().toISOString()
          };

          // Emit to socket room
          io.to(`match_${matchId}`).emit('new_message', messageData);

          res.json({ success: true, message: messageData });
        }
      );
    }
  );
});

// Socket.io for real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_match', (matchId) => {
    socket.join(`match_${matchId}`);
    console.log(`Socket ${socket.id} joined match ${matchId}`);
  });

  socket.on('leave_match', (matchId) => {
    socket.leave(`match_${matchId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`Coupling server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});
