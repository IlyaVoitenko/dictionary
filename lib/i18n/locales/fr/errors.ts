const errors = {
  'err.generic':
    'Une erreur s’est produite. Réessayez ; si cela se répète, rechargez la page.',
  'err.offline': 'Serveur injoignable. Vérifiez votre connexion et réessayez.',
  'err.rejected':
    'La requête a été bloquée. Rechargez la page et réessayez.',
  'err.auth_required': 'Connectez-vous d’abord.',
  'err.session_expired': 'Votre session a expiré. Reconnectez-vous.',
  'err.too_many_attempts': 'Trop de tentatives. Réessayez plus tard.',
  'err.too_many_attempts_15': 'Trop de tentatives. Réessayez dans 15 minutes.',
  'err.too_many_requests': 'Trop de requêtes. Réessayez plus tard.',
  'err.too_much_data':
    'Trop de données à synchroniser. Supprimez les sets dont vous n’avez plus besoin et réessayez.',
  'err.set_too_big': 'Cette liste est trop volumineuse pour être partagée par lien.',
  'err.email_taken': 'Un compte avec cette adresse e-mail existe déjà. Essayez de vous connecter.',
  'err.share_not_found': 'Lien introuvable ou accès désactivé.',
  'err.wrong_current_password': 'Le mot de passe actuel est incorrect.',
  'err.signup_closed': 'Les inscriptions sont fermées.',
  'err.wrong_password': 'Mot de passe incorrect.',
  'err.wrong_credentials': 'E-mail ou mot de passe incorrect.',
  'err.passwords_required': 'Saisissez votre mot de passe actuel et le nouveau.',
  'err.credentials_required': 'Saisissez votre e-mail et votre mot de passe.',
  'err.invalid_email': 'Cette adresse e-mail ne semble pas valide.',
  'err.password_too_short': 'Le mot de passe doit comporter au moins 8 caractères.',
  'err.password_too_long': 'Le mot de passe est trop long.',
  'err.too_many_shares': 'Trop de liens. Désactivez ceux dont vous n’avez plus besoin.',
  'err.invalid_set':
    'Ajoutez un titre et au moins une carte, puis partagez à nouveau.',
  'err.invalid_data':
    'Les données de synchronisation sont endommagées. Rechargez la page et réessayez.',
  'err.server': 'Erreur du serveur. Réessayez plus tard.',
};

export default errors;
