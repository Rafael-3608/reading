# Reading Universe

Plataforma web para que leitores e escritores compartilhem histórias. O projeto
oferece publicação de obras em capítulos, catálogo de livros em português,
indicação de obras acadêmicas, perfil personalizável e acompanhamento da leitura.

O sistema é composto por páginas em HTML, CSS e JavaScript e por um servidor
Node.js que não depende de bibliotecas externas e não utiliza banco de dados
nesta versão (os dados são gravados em arquivos JSON).

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Requisitos](#requisitos)
3. [Instalação e execução](#instalação-e-execução)
4. [Configuração](#configuração)
5. [Estrutura do projeto](#estrutura-do-projeto)
6. [Segurança](#segurança)
7. [Armazenamento de dados](#armazenamento-de-dados)
8. [Limitações conhecidas](#limitações-conhecidas)
9. [Autores](#autores)
10. [Licença](#licença)

## Funcionalidades

- **Contas de usuário:** cadastro, autenticação e encerramento de sessão.
- **Escrita e publicação:** criação de obras com título, sinopse e capítulos;
  edição de capítulos; publicação, retorno a rascunho e exclusão.
- **Leitura:** exploração das obras publicadas por outros autores, com marcação
  de favoritas e retomada da leitura no capítulo e no ponto em que o leitor parou.
- **Catálogo de livros:** livros com edição em português, obtidos da Open
  Library, com sugestões associadas ao kit temático escolhido e busca.
- **Obras acadêmicas:** indicação de e-books e trabalhos de acesso público, com
  resumo e ligação para a fonte oficial.
- **Perfil:** foto escolhida entre personagens da literatura ou enviada pelo
  usuário (PNG ou JPG), lista de obras favoritas e preferências de aparência.
- **Temas:** automático, escuro (padrão), claro, sépia e alto contraste.
- **Assistente:** o Lumina Bot responde a perguntas frequentes sobre o site.

## Requisitos

- [Node.js](https://nodejs.org/) versão 18 ou superior (recomenda-se a versão LTS).
- Navegador atualizado.

Não há dependências a instalar (`npm install` não é necessário).

## Instalação e execução

```bash
git clone -b nova-versao https://github.com/<usuario>/<repositorio>.git
cd <repositorio>
npm start
```

Em seguida, acessar `http://localhost:3000` e criar uma conta em "Criar conta".

As páginas HTML não devem ser abertas diretamente pelo sistema de arquivos nem
por extensões como o Live Server, pois dependem da API fornecida pelo servidor.

A porta pode ser alterada pela variável de ambiente `PORT`
(por exemplo, `PORT=3001 npm start`).

## Configuração

| Item | Onde | Finalidade |
| --- | --- | --- |
| Contato da Open Library | `CONTATO` em `servidor/livros.js` ou variável `OPENLIBRARY_CONTATO` | Identifica a aplicação perante a Open Library e eleva o limite de 1 para 3 consultas por segundo. Opcional. |
| Obras acadêmicas | `servidor/acervo.js` | Lista curada de obras. Utilizar apenas ligações públicas (https) e resumos redigidos com palavras próprias. |
| Personagens do perfil | `servidor/personagens.js` | Personagens disponíveis como foto de perfil. |
| Cores dos temas | `css/temas.css` | Paleta de cada tema. |

## Estrutura do projeto

```text
servidor/   servidor.js (site e API), autenticacao.js (senhas e sessões),
            repositorio.js (armazenamento), livros.js (catálogo),
            acervo.js (obras acadêmicas), personagens.js, erros.js
css/        estilos globais, por página e temas
js/auth/    login, cadastro, encerramento e verificação de sessão
js/utils/   cliente da API, temas, avatar, favoritos, datas e validações
js/leitores/ barra lateral, biblioteca, catálogo, perfil, favoritas e assistente
js/obras/   editor, capítulos, publicação e leitura
imagens/    logomarca
database/   modelo lógico e migrações (em elaboração)
```

## Segurança

- **Senhas:** armazenadas apenas como hash (scrypt, com sal aleatório); mínimo de
  8 caracteres.
- **Sessão:** cookie `HttpOnly` e `SameSite=Strict`, assinado por HMAC, com
  validade de 7 dias e inacessível ao JavaScript da página.
- **Tentativas de acesso:** após 5 falhas, a conta é bloqueada por 15 minutos;
  há também limite de cadastros por hora por computador.
- **Requisições forjadas (CSRF):** operações que alteram dados exigem cabeçalho
  próprio e verificação de origem.
- **Autorização:** rascunhos são visíveis apenas ao autor; obras publicadas
  podem ser lidas por usuários autenticados e alteradas somente pelo autor. Todas
  as regras são verificadas no servidor.
- **Arquivos enviados:** as fotos de perfil são recortadas e reduzidas pelo
  navegador (o que remove metadados) e revalidadas pelo servidor, que aceita
  somente JPEG de tamanho reduzido.
- **Entrega de arquivos:** somente as pastas públicas e as páginas da raiz são
  servidas; `servidor/` e `servidor/dados/` nunca são expostas.
- **Política de conteúdo (CSP):** permite scripts apenas do próprio site.
- O servidor aceita conexões somente do próprio computador (`127.0.0.1`).

## Armazenamento de dados

Os dados são gravados em `servidor/dados/`, pasta criada automaticamente e
**excluída do controle de versão**:

- `usuarios.json`: contas, hash das senhas, favoritos e progresso de leitura;
- `obras.json`: obras e capítulos;
- `fotos/`: fotos de perfil enviadas;
- `segredo.key`: chave de assinatura das sessões (confidencial).

O navegador não guarda obras, senhas nem a sessão; somente as preferências
visuais (kit temático e tema).

**Migração para PostgreSQL.** O acesso aos dados está concentrado em
`servidor/repositorio.js`. Para adotar um banco de dados, basta reescrever esse
arquivo mantendo as funções por ele exportadas; as demais partes do sistema não
precisam ser alteradas.

## Limitações conhecidas

- Não há recuperação de senha, pois esta exige o envio de e-mails.
- O encerramento de sessão remove o cookie do navegador, mas uma sessão já
  copiada permanece válida até expirar (limitação do modelo sem banco de dados).
- Para uso na internet, seriam necessários HTTPS, recuperação de senha, banco de
  dados e revisão de segurança adicional. Esta versão é adequada a estudo e a
  testes locais.

## Autores

- [Rafael D](https://github.com/Rafael-3608)
- [Ana Clara](https://github.com/anaclara-17)
- [Dayana Lisboa](https://github.com/lisbooaday)
- [Lucas Borges](https://github.com/luc45887)
- [José Arthur](https://github.com/josearthursf0110-arch)

## Licença

Este projeto é distribuído sob a licença MIT. O texto completo encontra-se no
arquivo [LICENSE](LICENSE).

A licença abrange o código-fonte. A logomarca e os conteúdos de terceiros (dados e
capas da [Open Library](https://openlibrary.org) e as obras indicadas na seção
acadêmica) permanecem sujeitos aos respectivos direitos e termos de uso.
