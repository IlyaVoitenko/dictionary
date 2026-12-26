const errors = {
  'err.generic':
    'Algo deu errado. Tente de novo; se repetir, recarregue a página.',
  'err.offline': 'Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.',
  'err.rejected':
    'O pedido foi bloqueado. Recarregue a página e tente de novo.',
  'err.auth_required': 'Entre na conta primeiro.',
  'err.session_expired': 'A sessão expirou. Entre novamente.',
  'err.too_many_attempts': 'Muitas tentativas. Tente novamente mais tarde.',
  'err.too_many_attempts_15': 'Muitas tentativas. Tente novamente em 15 minutos.',
  'err.too_many_requests': 'Muitas solicitações. Tente novamente mais tarde.',
  'err.too_much_data':
    'Dados demais para sincronizar. Apague os conjuntos de que já não precisa e tente de novo.',
  'err.set_too_big': 'Este conjunto é grande demais para ser compartilhado por link.',
  'err.email_taken': 'Já existe uma conta com este e-mail. Tente entrar.',
  'err.share_not_found': 'Link não encontrado, ou o acesso a ele foi desativado.',
  'err.wrong_current_password': 'A senha atual está incorreta.',
  'err.signup_closed': 'O cadastro está fechado.',
  'err.wrong_password': 'Senha incorreta.',
  'err.wrong_credentials': 'E-mail ou senha incorretos.',
  'err.passwords_required': 'Digite a senha atual e a nova senha.',
  'err.credentials_required': 'Digite o e-mail e a senha.',
  'err.invalid_email': 'Esse endereço de e-mail não parece correto.',
  'err.password_too_short': 'A senha deve ter no mínimo 8 caracteres.',
  'err.password_too_long': 'A senha é longa demais.',
  'err.too_many_shares': 'Links demais. Desative os que não forem necessários.',
  'err.invalid_set':
    'Adicione um título e pelo menos um cartão e partilhe de novo.',
  'err.invalid_data':
    'Os dados de sincronização estão danificados. Recarregue a página e tente de novo.',
  'err.server': 'Erro no servidor. Tente novamente mais tarde.',
};

export default errors;
