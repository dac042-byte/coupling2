// Theme management
function toggleTheme() {
  const html = document.documentElement;
  const currentTheme = html.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';

  html.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  updateThemeUI(newTheme);
}

function updateThemeUI(theme) {
  const themeIcon = document.getElementById('theme-icon');
  const themeText = document.getElementById('theme-text');

  if (theme === 'light') {
    themeIcon.textContent = '☀️';
    themeText.textContent = 'Dark Mode';
  } else {
    themeIcon.textContent = '🌙';
    themeText.textContent = 'Light Mode';
  }
}

// Initialize theme on page load
(function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => updateThemeUI(savedTheme));
  } else {
    updateThemeUI(savedTheme);
  }
})();
