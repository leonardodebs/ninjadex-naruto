# Changelog - Ninjadex

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

## [2.1.0] - 2026-12-30

Reúne tudo o que mudou desde a versão 2.0.0, entre março e dezembro de 2026.

### ✨ Novas Funcionalidades
- **Endereço por personagem:** cada um dos 81 personagens tem página própria, com título, descrição e imagem de compartilhamento.
- **Facção Ōtsutsuki:** o clã virou opção de filtro, e o filtro "Outros" saiu por não ter mais personagens.
- **Busca sem acento:** "jugo" encontra "Jūgo".
- **Tema salvo:** o modo claro ou escuro escolhido continua na próxima visita.
- **Página 404:** endereço inexistente mostra uma página própria e responde com o código correto.

### 🎨 Experiência e Acessibilidade
- **Ficha mais fluida:** o fechamento caiu de 0,78 s para 0,27 s, em teste com processador 4 vezes mais lento.
- **Botão Voltar:** fechar a ficha não faz mais o Voltar abri-la de novo.
- **Página parada ao fundo:** ela não rola mais com a ficha ou a comparação aberta.
- **Uso pelo teclado:** Esc fecha a ficha e a comparação, e o foco fica dentro delas enquanto estão abertas.
- **Leitura:** texto mínimo de 12 px e cores com mais contraste.

### 🐛 Correções
- **Rank no dossiê:** mostra o rank do próprio personagem, em vez de "Rank S" fixo.
- **Nome do mestre:** não passa mais da borda no celular.
- **Banner de cookies:** acentos corrigidos.

### 🛡️ Segurança e Privacidade
- **Google Analytics com consentimento:** só carrega depois do aceite no banner de cookies.
- **Política de Privacidade e Termos de Uso:** páginas novas, escritas com base na LGPD.
- **Cabeçalhos de segurança:** CSP sem `unsafe-inline` nos scripts, HSTS e outras proteções enviadas pelo servidor.
- **Chave fora do site:** removida a configuração que podia incluir a `GEMINI_API_KEY` nos arquivos públicos.
- **Recursos próprios:** imagens, fontes e texturas são servidas pelo próprio site, sem proxy externo.
- **Dependências:** atualizadas, com os 22 alertas abertos em dezembro resolvidos.

### ⚡ Performance
- **Imagens:** as 81 em uso passaram de 6,1 MB para 2,9 MB, e 17 arquivos sem uso foram apagados.
- **Carregamento inicial:** o código da página caiu de 206 KB para 120 KB compactados em julho, com o gráfico da comparação carregado só quando é aberto.

### 🔎 SEO
- **Páginas prontas no build:** o conteúdo de cada personagem já vem no HTML.
- **Links rastreáveis:** a página inicial tem links para os 81 personagens, e eles têm links entre si.
- **Sitemap:** inclui todas as páginas e ganhou um índice.

### 🔧 Manutenção
- **Integração contínua:** tipos, 25 testes e build rodam a cada PR.
- **Dependabot:** ativado para os pacotes e para o GitHub Actions.
- **Organização:** scripts de apoio reunidos em `tools/` e README revisado.

## [2.0.0] - 2026-03-14

### ✨ Novas Funcionalidades
- **Ninjadex Core:** Transformação completa do exemplo base em uma enciclopédia ninja funcional.
- **Sistema de Busca:** Implementação de busca em tempo real por nome de Shinobi.
- **Filtros Avançados:** Adição de filtros por Vila Oculta, Rank Ninja, Raridade e Dōjutsu.
- **Modo Comparação (Sharingan):** Interface dedicada para comparar estatísticas de dois ninjas lado a lado com gráficos de radar.
- **Temas Dinâmicos:** Suporte completo para Modo Escuro (Dark Mode) e Modo Claro, com persistência visual.
- **Easter Egg:** Adição do "Modo Chidori" ativado por sequência de teclas.

### 🛡️ Segurança e Performance
- **Análise de Segurança:** Auditoria completa de requisitos de segurança (XSS, Referrer Policy, Gestão de Segredos).
- **Referrer Policy:** Implementação de `no-referrer` em todas as mídias externas para maior privacidade.
- **Otimização de Imagens:** Integração com proxy de imagens para carregamento mais estável de assets da Wikia.
- **Lazy Loading:** Implementação de carregamento preguiçoso para imagens na galeria principal.

### 📝 Documentação
- **README.md:** Criação de documentação completa em português com guia de tecnologias e estrutura.
- **Metadata:** Atualização de metadados oficiais do app.

---
*Nota: Este release marca a transição de um protótipo para uma aplicação funcional completa.*
