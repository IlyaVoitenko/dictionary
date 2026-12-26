const errors = {
  'err.generic':
    'Algo salió mal. Inténtalo de nuevo; si se repite, recarga la página.',
  'err.offline': 'No se puede conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
  'err.rejected':
    'La solicitud fue bloqueada. Recarga la página e inténtalo de nuevo.',
  'err.auth_required': 'Primero inicia sesión.',
  'err.session_expired': 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
  'err.too_many_attempts': 'Demasiados intentos. Inténtalo más tarde.',
  'err.too_many_attempts_15': 'Demasiados intentos. Inténtalo de nuevo en 15 minutos.',
  'err.too_many_requests': 'Demasiadas solicitudes. Inténtalo más tarde.',
  'err.too_much_data':
    'Demasiados datos para sincronizar. Elimina los sets que ya no necesites e inténtalo de nuevo.',
  'err.set_too_big': 'Este conjunto es demasiado grande para compartirlo con un enlace.',
  'err.email_taken': 'Ya existe una cuenta con este correo. Prueba a iniciar sesión.',
  'err.share_not_found': 'No se ha encontrado el enlace o se ha desactivado el acceso.',
  'err.wrong_current_password': 'La contraseña actual es incorrecta.',
  'err.signup_closed': 'El registro está cerrado.',
  'err.wrong_password': 'Contraseña incorrecta.',
  'err.wrong_credentials': 'Correo o contraseña incorrectos.',
  'err.passwords_required': 'Introduce la contraseña actual y la nueva.',
  'err.credentials_required': 'Introduce tu correo y tu contraseña.',
  'err.invalid_email': 'Esa dirección de correo no parece correcta.',
  'err.password_too_short': 'La contraseña debe tener al menos 8 caracteres.',
  'err.password_too_long': 'La contraseña es demasiado larga.',
  'err.too_many_shares': 'Demasiados enlaces. Desactiva los que no necesites.',
  'err.invalid_set':
    'Añade un título y al menos una tarjeta y vuelve a compartir.',
  'err.invalid_data':
    'Los datos de sincronización están dañados. Recarga la página e inténtalo de nuevo.',
  'err.server': 'Error del servidor. Inténtalo más tarde.',
};

export default errors;
