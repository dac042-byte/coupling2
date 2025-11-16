const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database('./coupling.db');

// Initialize database tables
function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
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
      )`, (err) => {
        if (err) reject(err);
      });

      db.run(`CREATE TABLE IF NOT EXISTS swipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        swiped_user_id INTEGER NOT NULL,
        direction TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (swiped_user_id) REFERENCES users(id),
        UNIQUE(user_id, swiped_user_id)
      )`, (err) => {
        if (err) reject(err);
      });

      db.run(`CREATE TABLE IF NOT EXISTS matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user1_id INTEGER NOT NULL,
        user2_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user1_id) REFERENCES users(id),
        FOREIGN KEY (user2_id) REFERENCES users(id),
        UNIQUE(user1_id, user2_id)
      )`, (err) => {
        if (err) reject(err);
      });

      db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id INTEGER NOT NULL,
        sender_id INTEGER NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (match_id) REFERENCES matches(id),
        FOREIGN KEY (sender_id) REFERENCES users(id)
      )`, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
}

const placeholderUsers = [
  // Technical users
  {
    email: 'alex.chen@mit.edu',
    name: 'Alex Chen',
    country: 'USA',
    university: 'MIT',
    userType: 'technical',
    bio: 'Full-stack developer passionate about AI and machine learning. Looking to build innovative products.',
    skills: 'React, Node.js, Python, TensorFlow',
    rating: 4.8
  },
  {
    email: 'sarah.johnson@stanford.edu',
    name: 'Sarah Johnson',
    country: 'USA',
    university: 'Stanford',
    userType: 'technical',
    bio: 'Mobile app developer with experience in iOS and Android. Love creating user-friendly experiences.',
    skills: 'Swift, Kotlin, Flutter, Firebase',
    rating: 4.6
  },
  {
    email: 'raj.patel@berkeley.edu',
    name: 'Raj Patel',
    country: 'USA',
    university: 'UC Berkeley',
    userType: 'technical',
    bio: 'Backend engineer specializing in scalable systems. Interested in fintech and blockchain.',
    skills: 'Java, Go, PostgreSQL, AWS',
    rating: 4.9
  },
  {
    email: 'emma.williams@oxford.ac.uk',
    name: 'Emma Williams',
    country: 'UK',
    university: 'Oxford',
    userType: 'technical',
    bio: 'CS student with a passion for web development and UI/UX design.',
    skills: 'JavaScript, React, CSS, Figma',
    rating: 4.5
  },
  {
    email: 'marcus.lee@caltech.edu',
    name: 'Marcus Lee',
    country: 'USA',
    university: 'Caltech',
    userType: 'technical',
    bio: 'Data scientist and ML engineer. Love working on projects that make a real impact.',
    skills: 'Python, PyTorch, SQL, Data Analytics',
    rating: 4.7
  },
  // Non-technical users
  {
    email: 'olivia.brown@harvard.edu',
    name: 'Olivia Brown',
    country: 'USA',
    university: 'Harvard',
    userType: 'non-technical',
    bio: 'Business student with an idea for a sustainable fashion marketplace. Willing to offer 25% equity.',
    skills: 'Marketing, Business Strategy, Design',
    equityOffer: 25,
    rating: 4.3
  },
  {
    email: 'james.taylor@yale.edu',
    name: 'James Taylor',
    country: 'USA',
    university: 'Yale',
    userType: 'non-technical',
    bio: 'Looking to build a mental health app for college students. Can offer 30% equity to the right engineer.',
    skills: 'Psychology, User Research, Content Creation',
    equityOffer: 30,
    rating: 4.4
  },
  {
    email: 'sophie.martin@cambridge.ac.uk',
    name: 'Sophie Martin',
    country: 'UK',
    university: 'Cambridge',
    userType: 'non-technical',
    bio: 'Want to create a study buddy matching platform. Offering 20% equity and clear project timeline.',
    skills: 'Project Management, Communication',
    equityOffer: 20,
    rating: 4.6
  },
  {
    email: 'daniel.garcia@columbia.edu',
    name: 'Daniel Garcia',
    country: 'USA',
    university: 'Columbia',
    userType: 'non-technical',
    bio: 'Economics major with a fintech startup idea. Looking for a technical co-founder, 35% equity available.',
    skills: 'Finance, Economics, Market Research',
    equityOffer: 35,
    rating: 4.5
  },
  {
    email: 'mia.anderson@princeton.edu',
    name: 'Mia Anderson',
    country: 'USA',
    university: 'Princeton',
    userType: 'non-technical',
    bio: 'Building a platform to connect local food producers with consumers. 15% equity offer.',
    skills: 'Business Development, Networking',
    equityOffer: 15,
    rating: 4.2
  },
  // More technical users
  {
    email: 'kevin.zhang@cmu.edu',
    name: 'Kevin Zhang',
    country: 'USA',
    university: 'Carnegie Mellon',
    userType: 'technical',
    bio: 'Robotics and AI enthusiast. Open to working on innovative hardware/software projects.',
    skills: 'C++, Python, ROS, Computer Vision',
    rating: 4.8
  },
  {
    email: 'lisa.kim@cornell.edu',
    name: 'Lisa Kim',
    country: 'USA',
    university: 'Cornell',
    userType: 'technical',
    bio: 'Frontend developer who loves creating beautiful, accessible web applications.',
    skills: 'Vue.js, TypeScript, SCSS, Accessibility',
    rating: 4.7
  },
  // More non-technical users
  {
    email: 'noah.wilson@duke.edu',
    name: 'Noah Wilson',
    country: 'USA',
    university: 'Duke',
    userType: 'non-technical',
    bio: 'Pre-med student with an idea for a telemedicine platform. Offering 28% equity.',
    skills: 'Healthcare, User Testing',
    equityOffer: 28,
    rating: 4.4
  },
  {
    email: 'ava.martinez@northwestern.edu',
    name: 'Ava Martinez',
    country: 'USA',
    university: 'Northwestern',
    userType: 'non-technical',
    bio: 'Journalism major wanting to build a fact-checking browser extension. 22% equity available.',
    skills: 'Writing, Research, Media',
    equityOffer: 22,
    rating: 4.3
  },
  {
    email: 'ethan.davis@uchicago.edu',
    name: 'Ethan Davis',
    country: 'USA',
    university: 'University of Chicago',
    userType: 'non-technical',
    bio: 'Philosophy student with a unique social networking concept. Willing to give 30% equity.',
    skills: 'Critical Thinking, Writing',
    equityOffer: 30,
    rating: 4.1
  }
];

async function seedDatabase() {
  console.log('Initializing database...');
  await initDatabase();
  console.log('Database initialized!');

  console.log('Seeding database with placeholder users...');

  for (const user of placeholderUsers) {
    const hashedPassword = await bcrypt.hash('password123', 10);

    db.run(
      `INSERT OR IGNORE INTO users (email, password, name, country, university, user_type, bio, skills, equity_offer, rating)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.email,
        hashedPassword,
        user.name,
        user.country,
        user.university,
        user.userType,
        user.bio,
        user.skills,
        user.equityOffer || 0,
        user.rating
      ],
      function(err) {
        if (err) {
          console.error(`Error inserting ${user.name}:`, err.message);
        } else {
          console.log(`✓ Added ${user.name}`);
        }
      }
    );
  }

  setTimeout(() => {
    console.log('\nDatabase seeded successfully!');
    console.log('All users have password: password123');
    db.close();
  }, 1000);
}

seedDatabase();
