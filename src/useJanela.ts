import { useEffect, useRef, type RefObject } from 'react';

const FOCAVEIS = 'button, a[href], [tabindex="0"]';

/**
 * Comportamento de janela modal: trava a rolagem da pagina, fecha com Esc,
 * mantem o Tab dentro da janela e devolve o foco a quem abriu.
 * `conteudo` muda quando a mesma janela troca de assunto (ex.: ir ao mestre).
 */
export const useJanela = (
  janela: RefObject<HTMLElement | null>,
  onClose: () => void,
  conteudo?: unknown,
): void => {
  const fechar = useRef(onClose);
  useEffect(() => {
    fechar.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const quemAbriu = document.activeElement as HTMLElement | null;
    const raiz = document.documentElement;

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar.current();
      if (e.key !== 'Tab' || !janela.current) return;

      const itens = [...janela.current.querySelectorAll<HTMLElement>(FOCAVEIS)];
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const atual = document.activeElement as HTMLElement;
      const fora = !itens.includes(atual);

      if (e.shiftKey && (fora || atual === primeiro)) {
        e.preventDefault();
        ultimo?.focus();
      } else if (!e.shiftKey && (fora || atual === ultimo)) {
        e.preventDefault();
        primeiro?.focus();
      }
    };

    raiz.classList.add('sem-rolagem');
    window.addEventListener('keydown', aoTeclar);
    return () => {
      raiz.classList.remove('sem-rolagem');
      window.removeEventListener('keydown', aoTeclar);
      if (document.activeElement === document.body) quemAbriu?.focus({ preventScroll: true });
    };
  }, [janela]);

  useEffect(() => {
    janela.current?.focus({ preventScroll: true });
  }, [janela, conteudo]);
};
