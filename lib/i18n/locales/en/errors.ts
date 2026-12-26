/** Тексты ошибок. Ключ — «err.» + код, который возвращает сервер или хранилище. */
const errors = {
  'err.generic':
    'Something went wrong. Try again; if it repeats, reload the page.',
  'err.offline': 'Can’t reach the server. Check your connection and try again.',
  'err.rejected':
    'The request was blocked. Reload the page and try again.',
  'err.auth_required': 'Sign in first.',
  'err.session_expired': 'Your session has expired. Sign in again.',
  'err.too_many_attempts': 'Too many attempts. Try again later.',
  'err.too_many_attempts_15': 'Too many attempts. Try again in 15 minutes.',
  'err.too_many_requests': 'Too many requests. Try again later.',
  'err.too_much_data':
    'Too much data to sync. Delete sets you no longer need and try again.',
  'err.set_too_big': 'This set is too big to share by link.',
  'err.email_taken': 'An account with this email already exists. Try signing in.',
  'err.share_not_found': 'Link not found, or access to it was turned off.',
  'err.wrong_current_password': 'The current password is incorrect.',
  'err.signup_closed': 'Sign-up is closed.',
  'err.wrong_password': 'Wrong password.',
  'err.wrong_credentials': 'Wrong email or password.',
  'err.passwords_required': 'Enter your current and new password.',
  'err.credentials_required': 'Enter your email and password.',
  'err.invalid_email': 'That email address doesn’t look right.',
  'err.password_too_short': 'The password must be at least 8 characters.',
  'err.password_too_long': 'The password is too long.',
  'err.too_many_shares': 'Too many links. Turn off the ones you don’t need.',
  'err.invalid_set':
    'Add a title and at least one card, then share again.',
  'err.invalid_data':
    'The sync data is damaged. Reload the page and try again.',
  'err.server': 'Server error. Try again later.',
} as const;

export default errors;
