const CHAVE = 'ninjadex-tema';

/** true se o visitante escolheu o tema escuro em uma visita anterior. */
export const temaEscuroSalvo = (): boolean => {
  try {
    return localStorage.getItem(CHAVE) === 'escuro';
  } catch {
    return false;
  }
};

export const salvarTema = (escuro: boolean): void => {
  try {
    localStorage.setItem(CHAVE, escuro ? 'escuro' : 'claro');
  } catch {
    /* localStorage indisponivel (modo privado restrito): ignora */
  }
};
