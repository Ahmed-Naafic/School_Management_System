// Utility function to clear localStorage and reload the page
// This can be called from the browser console if needed
window.clearAuthData = function() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  console.log('Auth data cleared. Reloading page...');
  window.location.reload();
};

// Log current auth state for debugging
window.getAuthState = function() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  console.log('Token:', token);
  console.log('User:', user);
  return { token, user };
};


