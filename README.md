# Coupling

A Tinder-like matching platform for ambitious students to connect and collaborate on projects. Coupling bridges the gap between non-technical idea makers and technical developers.

## Features

- **Swipe Interface**: Tinder-style card swiping to discover potential collaborators
- **User Profiles**: Detailed profiles with skills, equity offers, and ratings
- **Matching System**: Mutual right-swipes create matches
- **Real-time Chat**: Instant messaging with your matches using Socket.io
- **Theme Support**: Toggle between dark/purplish and light/pinkish themes
- **User Types**:
  - Technical: Engineers and developers looking for projects
  - Non-Technical: Idea makers offering equity for technical co-founders

## Tech Stack

- **Backend**: Node.js, Express
- **Database**: SQLite
- **Real-time**: Socket.io
- **Frontend**: Vanilla JavaScript, HTML, CSS
- **Authentication**: Express Sessions with bcrypt

## Installation

1. Install dependencies:
```bash
npm install
```

2. Seed the database with placeholder users:
```bash
node seed.js
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## Development

To run with auto-reload during development:
```bash
npm run dev
```

## Default Users

The database is seeded with 15 placeholder users (mix of technical and non-technical). All users have the password: `password123`

Example users:
- alex.chen@mit.edu - Technical (Full-stack developer)
- olivia.brown@harvard.edu - Non-Technical (25% equity offer)
- sarah.johnson@stanford.edu - Technical (Mobile developer)

## Project Structure

```
coupling2/
├── server.js              # Main server file
├── seed.js                # Database seeding script
├── coupling.db            # SQLite database
├── package.json           # Dependencies
├── public/                # Frontend files
│   ├── css/
│   │   └── styles.css     # All styles with theme support
│   ├── js/
│   │   ├── app.js         # Main app logic
│   │   └── theme.js       # Theme switching
│   ├── signin.html        # Sign in page
│   ├── signup.html        # Sign up page
│   └── app.html           # Main application
```

## How It Works

1. **Sign Up/Sign In**: Users create an account with their university email, country, and university
2. **Discover**: Swipe right on profiles you're interested in, left to pass
3. **Match**: When both users swipe right, a match is created
4. **Chat**: Start conversations with your matches
5. **Collaborate**: Connect and build projects together

## Business Model Ideas (Not Implemented)

- Limited swipes per week (premium for unlimited)
- "See who likes you" feature (premium)
- Advertisement slots
- Feedback system

## Future Enhancements

- Mobile app versions (iOS/Android)
- Advanced filtering (by skills, location, equity offer)
- Project showcase section
- Rating and review system for completed collaborations
- Video chat integration
- Privacy policy and terms of service

## Notes

- This is a prototype and should not be used in production without proper security reviews
- Add a privacy policy before launching
- Consider legal consultation for equity-related features
- Implement email verification for university students
- Add report/block functionality for user safety

## License

MIT
