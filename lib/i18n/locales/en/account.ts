/** Страница аккаунта: вход, синхронизация, пароль, удаление. */
const account = {
  'account.reminder.title': 'Daily reminder',
  'account.reminder.hint': 'A notification on this phone at the chosen time.',
  'account.reminder.time': 'Time',
  'account.reminder.denied': 'Notifications for End Words are turned off in the phone’s settings. Turn them on there and try again.',
  'account.reminder.bodyDue': 'Words to review: {n}',
  'account.reminder.body': 'Time to practise your words',
  'account.title': 'Account',
  'account.tab.login': 'Sign in',
  'account.tab.register': 'Sign up',
  'account.hint.login': 'Sign in to keep your sets and progress the same on all your devices.',
  'account.hint.register': 'The sets and progress on this device will be saved to your new account.',
  'account.email': 'Email',
  'account.password': 'Password',
  'account.passwordMin': 'At least 8 characters.',
  'account.wait': 'One moment…',
  'account.create': 'Create account',
  'account.signedInAs': 'Signed in as',
  'account.status.syncing': 'Syncing…',
  'account.status.error':
    'Can’t reach the server — your changes are saved on this device and will be sent later.',
  'account.status.synced': 'Synced at {time}',
  'account.status.pending': 'Waiting to sync',
  'account.summary': 'Sets: {sets}, words: {words}. Changes are sent automatically.',
  'account.syncNow': 'Sync now',
  'account.signOut': 'Sign out',
  'account.signOutConfirm':
    'Your latest changes couldn’t be sent to the server. If you sign out now, they’ll be lost. Sign out anyway?',
  'account.pw.title': 'Change password',
  'account.pw.current': 'Current password',
  'account.pw.new': 'New password, at least 8 characters',
  'account.pw.done': 'Password changed. You’ll need to sign in again on your other devices.',
  'account.pw.submit': 'Change password',
  'account.delete.title': 'Delete account',
  'account.delete.hint':
    'The account and its data on the server will be deleted permanently. Your sets will stay on this device.',
  'account.delete.password': 'Password to confirm',
  'account.delete.confirm': 'Delete permanently',
  'account.delete.button': 'Delete account',
} as const;

export default account;
