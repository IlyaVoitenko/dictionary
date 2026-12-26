const errors = {
  'err.generic':
    'Etwas ist schiefgelaufen. Versuch es noch einmal; wenn es wieder passiert, lade die Seite neu.',
  'err.offline': 'Der Server ist nicht erreichbar. Prüf deine Verbindung und versuch es noch einmal.',
  'err.rejected':
    'Die Anfrage wurde blockiert. Lade die Seite neu und versuch es noch einmal.',
  'err.auth_required': 'Melde dich zuerst an.',
  'err.session_expired': 'Deine Sitzung ist abgelaufen. Melde dich erneut an.',
  'err.too_many_attempts': 'Zu viele Versuche. Versuch es später noch einmal.',
  'err.too_many_attempts_15': 'Zu viele Versuche. Versuch es in 15 Minuten noch einmal.',
  'err.too_many_requests': 'Zu viele Anfragen. Versuch es später noch einmal.',
  'err.too_much_data':
    'Zu viele Daten für die Synchronisierung. Lösche Sets, die du nicht mehr brauchst, und versuch es noch einmal.',
  'err.set_too_big': 'Dieses Set ist zu groß, um es per Link zu teilen.',
  'err.email_taken': 'Mit dieser E-Mail-Adresse gibt es bereits ein Konto. Versuch, dich anzumelden.',
  'err.share_not_found': 'Der Link wurde nicht gefunden oder der Zugriff wurde deaktiviert.',
  'err.wrong_current_password': 'Das aktuelle Passwort ist falsch.',
  'err.signup_closed': 'Die Registrierung ist geschlossen.',
  'err.wrong_password': 'Falsches Passwort.',
  'err.wrong_credentials': 'E-Mail-Adresse oder Passwort ist falsch.',
  'err.passwords_required': 'Gib dein aktuelles und dein neues Passwort ein.',
  'err.credentials_required': 'Gib deine E-Mail-Adresse und dein Passwort ein.',
  'err.invalid_email': 'Diese E-Mail-Adresse sieht nicht richtig aus.',
  'err.password_too_short': 'Das Passwort muss mindestens 8 Zeichen lang sein.',
  'err.password_too_long': 'Das Passwort ist zu lang.',
  'err.too_many_shares': 'Zu viele Links. Deaktiviere die, die du nicht brauchst.',
  'err.invalid_set':
    'Füge einen Titel und mindestens eine Karte hinzu und teile das Set dann erneut.',
  'err.invalid_data':
    'Die Synchronisierungsdaten sind beschädigt. Lade die Seite neu und versuch es noch einmal.',
  'err.server': 'Serverfehler. Versuch es später noch einmal.',
};

export default errors;
