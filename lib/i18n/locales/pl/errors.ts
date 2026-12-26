const errors = {
  'err.generic':
    'Coś poszło nie tak. Spróbuj ponownie; jeśli to się powtórzy, odśwież stronę.',
  'err.offline': 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.',
  'err.rejected':
    'Żądanie zostało zablokowane. Odśwież stronę i spróbuj ponownie.',
  'err.auth_required': 'Najpierw się zaloguj.',
  'err.session_expired': 'Sesja wygasła. Zaloguj się ponownie.',
  'err.too_many_attempts': 'Zbyt wiele prób. Spróbuj później.',
  'err.too_many_attempts_15': 'Zbyt wiele prób. Spróbuj ponownie za 15 minut.',
  'err.too_many_requests': 'Zbyt wiele żądań. Spróbuj później.',
  'err.too_much_data':
    'Za dużo danych do synchronizacji. Usuń zestawy, których już nie potrzebujesz, i spróbuj ponownie.',
  'err.set_too_big': 'Ten zestaw jest zbyt duży, aby udostępnić go linkiem.',
  'err.email_taken': 'Konto z tym adresem e-mail już istnieje. Spróbuj się zalogować.',
  'err.share_not_found': 'Nie znaleziono linku lub dostęp przez niego został wyłączony.',
  'err.wrong_current_password': 'Obecne hasło jest nieprawidłowe.',
  'err.signup_closed': 'Rejestracja jest zamknięta.',
  'err.wrong_password': 'Nieprawidłowe hasło.',
  'err.wrong_credentials': 'Nieprawidłowy e-mail lub hasło.',
  'err.passwords_required': 'Podaj obecne i nowe hasło.',
  'err.credentials_required': 'Podaj e-mail i hasło.',
  'err.invalid_email': 'Ten adres e-mail wygląda na nieprawidłowy.',
  'err.password_too_short': 'Hasło musi mieć co najmniej 8 znaków.',
  'err.password_too_long': 'Hasło jest zbyt długie.',
  'err.too_many_shares': 'Zbyt wiele linków. Wyłącz te, których nie potrzebujesz.',
  'err.invalid_set':
    'Dodaj tytuł i co najmniej jedną fiszkę, a potem udostępnij ponownie.',
  'err.invalid_data':
    'Dane synchronizacji są uszkodzone. Odśwież stronę i spróbuj ponownie.',
  'err.server': 'Błąd serwera. Spróbuj później.',
};

export default errors;
