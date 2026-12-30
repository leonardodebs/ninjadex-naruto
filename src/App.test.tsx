import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { existsSync, readFileSync } from 'node:fs';
import App from './App';
import { NINJAS } from './data/ninjas';
import { semAcento } from './seo';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const esperar = (ms = 50) => act(() => new Promise((r) => setTimeout(r, ms)));
const ficha = () => document.querySelector('[role="dialog"][aria-modal]');
const tecla = (key: string) =>
  act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  });
const clicar = (seletor: string) =>
  act(async () => {
    document.querySelector<HTMLElement>(seletor)!.click();
  });

let raiz: Root;
const montar = async (url: string) => {
  window.history.replaceState({}, '', url);
  document.body.innerHTML = '<div id="root"></div>';
  raiz = createRoot(document.getElementById('root')!);
  await act(async () => raiz.render(<App />));
};

beforeEach(() => localStorage.clear());
afterEach(() => act(async () => raiz.unmount()));

describe('ficha e botao Voltar', () => {
  it('fechar volta para a home sem criar entrada nova no historico', async () => {
    await montar('/');
    await clicar('main h3');
    expect(window.location.pathname).toBe('/ninja/hashirama-senju');
    const entradas = window.history.length;

    await tecla('Escape');
    await tecla('Escape'); // Esc repetido nao pode voltar alem da home
    await esperar();
    expect(window.location.pathname).toBe('/');
    expect(window.history.length).toBe(entradas);
  });

  it('quem entrou direto pela ficha e foi ao mestre tambem cai na home', async () => {
    await montar('/ninja/tobirama-senju');
    await act(async () => {
      [...document.querySelectorAll<HTMLElement>('[role="dialog"] button')]
        .find((b) => b.textContent?.includes('Hashirama'))!
        .click();
    });
    expect(window.location.pathname).toBe('/ninja/hashirama-senju');

    await tecla('Escape');
    await esperar();
    expect(window.location.pathname).toBe('/');
  });
});

describe('ficha do personagem', () => {
  it('mostra o rank do proprio personagem', async () => {
    const ninja = NINJAS.find((n) => n.rarity === 'C')!;
    await montar(`/ninja/${semAcento(ninja.name).replace(/[^a-z0-9]+/g, '-')}`);
    expect(ficha()!.textContent).toContain('Dossiê de Rank C');
  });

  it('recebe o foco e trava a rolagem da pagina', async () => {
    await montar('/ninja/chiyo');
    expect(document.activeElement).toBe(ficha());
    expect(document.documentElement.classList.contains('sem-rolagem')).toBe(true);
  });
});

describe('tema', () => {
  it('continua escuro depois de recarregar', async () => {
    await montar('/');
    await clicar('button[aria-label="Usar tema escuro"]');
    await act(async () => raiz.unmount());
    await montar('/');
    expect(document.querySelector('button[aria-label="Usar tema claro"]')).not.toBeNull();
    expect(document.documentElement.classList.contains('escuro')).toBe(true);
  });
});

describe('dados e publicacao', () => {
  it('a busca ignora acentos', () => {
    expect(NINJAS.some((n) => semAcento(n.name).includes('jugo'))).toBe(true);
  });

  it('todas as imagens existem', () => {
    const faltando = NINJAS.filter((n) => !existsSync(`public${decodeURI(n.image)}`));
    expect(faltando.map((n) => n.name)).toEqual([]);
  });

  it('endereco inexistente responde 404, sem cair na home', () => {
    expect(JSON.parse(readFileSync('vercel.json', 'utf8')).rewrites).toBeUndefined();
    expect(existsSync('public/404.html')).toBe(true);
  });
});
