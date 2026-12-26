const errors = {
  'err.generic':
    'Qualcosa è andato storto. Riprova; se succede ancora, ricarica la pagina.',
  'err.offline': 'Impossibile raggiungere il server. Controlla la connessione e riprova.',
  'err.rejected':
    'La richiesta è stata bloccata. Ricarica la pagina e riprova.',
  'err.auth_required': 'Prima devi accedere.',
  'err.session_expired': 'La sessione è scaduta. Accedi di nuovo.',
  'err.too_many_attempts': 'Troppi tentativi. Riprova più tardi.',
  'err.too_many_attempts_15': 'Troppi tentativi. Riprova tra 15 minuti.',
  'err.too_many_requests': 'Troppe richieste. Riprova più tardi.',
  'err.too_much_data':
    'Troppi dati da sincronizzare. Elimina i set che non ti servono più e riprova.',
  'err.set_too_big': 'Questo set è troppo grande per essere condiviso tramite link.',
  'err.email_taken': 'Esiste già un account con questa email. Prova ad accedere.',
  'err.share_not_found': 'Link non trovato o accesso disattivato.',
  'err.wrong_current_password': 'La password attuale non è corretta.',
  'err.signup_closed': 'Le registrazioni sono chiuse.',
  'err.wrong_password': 'Password errata.',
  'err.wrong_credentials': 'Email o password errata.',
  'err.passwords_required': 'Inserisci la password attuale e quella nuova.',
  'err.credentials_required': 'Inserisci email e password.',
  'err.invalid_email': 'Questo indirizzo email non sembra corretto.',
  'err.password_too_short': 'La password deve avere almeno 8 caratteri.',
  'err.password_too_long': 'La password è troppo lunga.',
  'err.too_many_shares': 'Troppi link. Disattiva quelli che non ti servono.',
  'err.invalid_set':
    'Aggiungi un titolo e almeno una scheda, poi condividi di nuovo.',
  'err.invalid_data':
    'I dati di sincronizzazione sono danneggiati. Ricarica la pagina e riprova.',
  'err.server': 'Errore del server. Riprova più tardi.',
};

export default errors;
