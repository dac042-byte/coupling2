// Global state
let currentUser = null;
let potentialMatches = [];
let currentMatchIndex = 0;
let matches = [];
let currentChatMatchId = null;
let socket = null;

// Initialize app
async function init() {
  try {
    // Get current user
    const response = await fetch('/api/user');
    if (!response.ok) {
      window.location.href = '/signin.html';
      return;
    }

    currentUser = await response.json();
    document.getElementById('user-name').textContent = currentUser.name;

    // Initialize socket
    socket = io();

    // Set up navigation
    setupNavigation();

    // Load initial page
    await loadPotentialMatches();
  } catch (error) {
    console.error('Initialization error:', error);
    window.location.href = '/signin.html';
  }
}

// Navigation
function setupNavigation() {
  const navButtons = document.querySelectorAll('.nav-btn');

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.getAttribute('data-page');
      showPage(page);
    });
  });
}

function showPage(page) {
  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-page') === page) {
      btn.classList.add('active');
    }
  });

  // Show correct page
  document.getElementById('discover-page').style.display = 'none';
  document.getElementById('matches-page').style.display = 'none';
  document.getElementById('chat-page').style.display = 'none';

  if (page === 'discover') {
    document.getElementById('discover-page').style.display = 'block';
  } else if (page === 'matches') {
    document.getElementById('matches-page').style.display = 'block';
    loadMatches();
  } else if (page === 'chat') {
    document.getElementById('chat-page').style.display = 'block';
  }
}

// Sign out
async function signOut() {
  try {
    await fetch('/api/signout', { method: 'POST' });
    window.location.href = '/signin.html';
  } catch (error) {
    console.error('Sign out error:', error);
  }
}

// Load potential matches
async function loadPotentialMatches() {
  try {
    const response = await fetch('/api/potential-matches');
    potentialMatches = await response.json();
    currentMatchIndex = 0;

    if (potentialMatches.length > 0) {
      displayCurrentCard();
      document.getElementById('swipe-actions').style.display = 'flex';
    } else {
      showNoMoreCards();
    }
  } catch (error) {
    console.error('Error loading matches:', error);
  }
}

// Display current card
function displayCurrentCard() {
  const cardStack = document.getElementById('card-stack');

  if (currentMatchIndex >= potentialMatches.length) {
    showNoMoreCards();
    return;
  }

  const user = potentialMatches[currentMatchIndex];

  cardStack.innerHTML = `
    <div class="swipe-card">
      <div class="card-header">
        <h2 class="card-name">${user.name}</h2>
        <p class="card-location">📍 ${user.university}, ${user.country}</p>
        <span class="card-type">${user.user_type === 'technical' ? '💻 Technical' : '💡 Idea Maker'}</span>
        ${user.rating > 0 ? `<div class="rating">⭐ ${user.rating.toFixed(1)}</div>` : ''}
      </div>

      <div class="card-body">
        ${user.bio ? `
          <div class="card-section">
            <h3>About</h3>
            <p>${user.bio}</p>
          </div>
        ` : ''}

        ${user.skills ? `
          <div class="card-section">
            <h3>${user.user_type === 'technical' ? 'Skills' : 'Interests'}</h3>
            <div class="card-skills">
              ${user.skills.split(',').map(skill => `<span class="skill-tag">${skill.trim()}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${user.equity_offer > 0 ? `
          <div class="card-section">
            <h3>Equity Offer</h3>
            <span class="equity-badge">${user.equity_offer}% Equity Available</span>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  // Add swipe gesture support (optional - can be enhanced with touch events)
  setupCardGestures();
}

// Setup card gestures (basic implementation)
function setupCardGestures() {
  const card = document.querySelector('.swipe-card');
  if (!card) return;

  let startX = 0;
  let currentX = 0;
  let isDragging = false;

  card.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    currentX = e.clientX - startX;
    card.style.transform = `translateX(${currentX}px) rotate(${currentX / 20}deg)`;
  });

  document.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;

    if (Math.abs(currentX) > 100) {
      if (currentX > 0) {
        swipe('right');
      } else {
        swipe('left');
      }
    } else {
      card.style.transform = '';
    }
  });

  // Touch events for mobile
  card.addEventListener('touchstart', (e) => {
    isDragging = true;
    startX = e.touches[0].clientX;
  });

  card.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    currentX = e.touches[0].clientX - startX;
    card.style.transform = `translateX(${currentX}px) rotate(${currentX / 20}deg)`;
  });

  card.addEventListener('touchend', () => {
    if (!isDragging) return;
    isDragging = false;

    if (Math.abs(currentX) > 100) {
      if (currentX > 0) {
        swipe('right');
      } else {
        swipe('left');
      }
    } else {
      card.style.transform = '';
    }
  });
}

// Swipe action
async function swipe(direction) {
  if (currentMatchIndex >= potentialMatches.length) return;

  const user = potentialMatches[currentMatchIndex];
  const card = document.querySelector('.swipe-card');

  // Animate card out
  if (card) {
    const exitX = direction === 'right' ? 1000 : -1000;
    card.style.transition = 'transform 0.3s ease';
    card.style.transform = `translateX(${exitX}px) rotate(${exitX / 20}deg)`;

    setTimeout(() => {
      card.style.transition = '';
    }, 300);
  }

  try {
    const response = await fetch('/api/swipe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        swipedUserId: user.id,
        direction: direction
      })
    });

    const data = await response.json();

    if (data.matched) {
      // Show match modal
      showMatchModal();
    }

    // Move to next card
    currentMatchIndex++;

    setTimeout(() => {
      displayCurrentCard();
    }, 300);
  } catch (error) {
    console.error('Swipe error:', error);
  }
}

// Show no more cards message
function showNoMoreCards() {
  const cardStack = document.getElementById('card-stack');
  cardStack.innerHTML = `
    <div class="no-more-cards">
      <h2>No more matches for now</h2>
      <p>Check back later for more potential collaborators!</p>
    </div>
  `;
  document.getElementById('swipe-actions').style.display = 'none';
}

// Match modal
function showMatchModal() {
  const modal = document.getElementById('match-modal');
  modal.classList.add('active');
}

function closeMatchModal() {
  const modal = document.getElementById('match-modal');
  modal.classList.remove('active');
}

function viewMatches() {
  closeMatchModal();
  showPage('matches');
}

// Load matches
async function loadMatches() {
  try {
    const response = await fetch('/api/matches');
    matches = await response.json();

    const container = document.getElementById('matches-container');

    if (matches.length === 0) {
      container.innerHTML = `
        <div class="no-more-cards">
          <h2>No matches yet</h2>
          <p>Start swiping to find your collaborators!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = matches.map(match => `
      <div class="match-card" onclick="openChat(${match.match_id}, '${match.name}')">
        <h3>${match.name}</h3>
        <p class="info">📍 ${match.university}, ${match.country}</p>
        <p class="info">${match.user_type === 'technical' ? '💻 Technical' : '💡 Idea Maker'}</p>
        ${match.rating > 0 ? `<p class="info">⭐ ${match.rating.toFixed(1)}</p>` : ''}
        ${match.last_message ? `
          <div class="last-message">
            ${match.last_message}
          </div>
        ` : '<div class="last-message">Start a conversation!</div>'}
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading matches:', error);
  }
}

// Chat functions
async function openChat(matchId, userName) {
  currentChatMatchId = matchId;
  document.getElementById('chat-user-name').textContent = userName;

  // Join socket room
  if (socket) {
    socket.emit('join_match', matchId);

    // Listen for new messages
    socket.off('new_message'); // Remove old listeners
    socket.on('new_message', (message) => {
      if (message.match_id === currentChatMatchId) {
        displayMessage(message);
      }
    });
  }

  // Load existing messages
  await loadMessages(matchId);

  // Show chat page
  showPage('chat');
}

async function loadMessages(matchId) {
  try {
    const response = await fetch(`/api/messages/${matchId}`);
    const messages = await response.json();

    const container = document.getElementById('messages-container');
    container.innerHTML = '';

    messages.forEach(message => {
      displayMessage(message);
    });

    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
  } catch (error) {
    console.error('Error loading messages:', error);
  }
}

function displayMessage(message) {
  const container = document.getElementById('messages-container');
  const isSent = message.sender_id === currentUser.id;

  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
  messageDiv.innerHTML = `
    ${message.message}
    <div class="message-time">${formatTime(message.created_at)}</div>
  `;

  container.appendChild(messageDiv);
  container.scrollTop = container.scrollHeight;
}

async function sendMessage() {
  const input = document.getElementById('chat-input');
  const message = input.value.trim();

  if (!message || !currentChatMatchId) return;

  try {
    const response = await fetch('/api/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        matchId: currentChatMatchId,
        message: message
      })
    });

    if (response.ok) {
      input.value = '';
    }
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

function handleChatKeyPress(event) {
  if (event.key === 'Enter') {
    sendMessage();
  }
}

// Utility functions
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

// Initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
