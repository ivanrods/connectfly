# ConnectFly — Client

Front-end do ConnectFly: interface de chat em tempo real construída com React, Vite, Material UI e Socket.IO. Consome a API e os eventos do [`server/`](../server/README.md).

Veja também o [README geral](../README.md) e o [README do server](../server/README.md).

---

## Stack

- **React 19** + **Vite 7** (ESM)
- **Material UI (MUI) 7** + Emotion (tema em `src/theme/theme.js`)
- **React Router 7** (rotas `/login`, `/register` e rota privada `*` → Chat)
- **React Hook Form** + **Zod** (formulários de login/registro/perfil)
- **Socket.IO Client** (tempo real)
- **ESLint** (flat config, `eslint.config.js`)

---

## Como rodar

Pré-requisito: **Node.js 20+** e o `server/` rodando.

```bash
cd client
npm ci
cp .env.example .env
# edite .env se necessário
npm run dev
```

### Variável de ambiente (`client/.env`)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3333` | URL base da API e do Socket.IO (usada por `src/services/http.js` e `src/context/socket-context.jsx`) |

> Variáveis expostas ao navegador no Vite precisam começar com `VITE_`. Nunca coloque segredos nesse arquivo.

### Scripts

| Script | Comando | Descrição |
| --- | --- | --- |
| `dev` | `vite` | Servidor de desenvolvimento (`http://localhost:5173`) |
| `build` | `vite build` | Build de produção em `dist/` |
| `preview` | `vite preview` | Serve localmente o build gerado |
| `lint` | `eslint .` | Checagem de código (ignora `dist`) |

> `client/dist/` está versionado neste repositório: rodar `npm run build` atualiza os arquivos/hashes em `dist/`.

---

## Arquitetura

O client foi organizado em camadas com responsabilidades bem definidas:

1. **Camada HTTP (`src/services/http.js`)** — único ponto que conhece `API_URL`, lê o token de `localStorage`, anexa `Authorization: Bearer <token>`, monta `FormData` quando necessário, interpreta respostas JSON/texto e converte erros HTTP em `Error` com `status` e `data`.
2. **Serviços por recurso (`src/services/*.service.js`)** — funções finas que chamam `http` para cada domínio: `auth`, `users`, `conversations`, `messages`. Componentes e hooks **não chamam `fetch` diretamente**.
3. **Fonte única de sessão (`src/context/auth-context.jsx`)** — guarda `user`, `token`, `loading`, `error` e expõe `signIn`, `signUp`, `signOut`, `updateUserLocal`. Restaura a sessão do `localStorage` no boot e é a única fonte de verdade para identidade. `src/hooks/use-profile.js` sincroniza perfil/avatar com esse contexto em vez de manter estado paralelo.
4. **Socket ligado à sessão (`src/context/socket-context.jsx`)** — cria a conexão `io(API_URL, { auth: { token } })` somente quando existe `token`, e desconecta no logout/troca de token. No `connect`, emite `joinUser`. A conexão é exposta por `useSocket()`.
5. **Eventos centralizados (`src/lib/socket-events.js`)** — constantes `SOCKET_EVENTS` usadas por client e hooks; `src/hooks/useSocketEvent.js` padroniza `on/off` com limpeza automática no unmount. Nenhum componente repete strings de eventos.
6. **Hooks de dados e tempo real (`src/hooks/`)** — um hook por responsabilidade (`useConversations`, `useMessages`, `useSendMessage`, `useProfile`, `useUsers`, `useOnlineStatus`, `useFavoriteConversation` e hooks `*-socket` correspondentes). Expõem `loading` e `error` de forma consistente.
7. **Controlador do Chat (`src/pages/Chat/hooks/useChatController.js`)** — concentra toda a orquestração da tela: seleção de conversa, modais, estados, chamadas aos hooks, handlers de socket e efeitos de alerta. `src/pages/Chat.jsx` fica como composição fina de UI.
8. **Componentes (`src/components/` e `src/pages/Chat/components/`)** — componentes compartilhados na raiz; componentes específicos do chat agrupados junto à página.
9. **Feedback global (`src/context/alert-context.jsx`)** — `showAlert(mensagem, severidade)` renderiza um `Snackbar` MUI; erros de mutations, downloads e listagens são exibidos por ali em vez de `console.error`.

### Estrutura de pastas

```txt
client/
├── index.html
├── package.json
├── vite.config.js          # plugin react + alias @ -> ./src
├── jsconfig.json           # paths @/* -> ./src/* (sem baseUrl, depreciado no TS 6+)
├── eslint.config.js
├── .env.example
├── dist/                   # build versionado
└── src/
    ├── main.jsx            # providers + BrowserRouter + lazy(Chat)
    ├── pages/
    │   ├── Login.jsx
    │   ├── Register.jsx
    │   ├── Chat.jsx        # composição fina (usa useChatController)
    │   └── Chat/
    │       ├── hooks/
    │       │   └── useChatController.js
    │       └── components/
    │           ├── ChatHeader.jsx
    │           ├── CreateConversation.jsx
    │           ├── MessageInput.jsx
    │           ├── MessageItem.jsx
    │           ├── MessageList.jsx
    │           └── Sidebar.jsx
    ├── components/         # EditProfile, ImageViewer, LoadingPage
    ├── context/            # auth-context, socket-context, alert-context
    ├── services/           # http.js, auth.service, users.service,
    │                       # conversations.service, messages.service
    ├── hooks/              # hooks de dados + hooks de socket + useSocketEvent
    ├── lib/                # socket-events.js, schemas/auth-schema.js
    ├── routes/             # PrivateRoute.jsx
    ├── theme/              # theme.js
    ├── utils/              # format-date.js
    └── assets/             # background.webp
```

### Alias `@/`

`vite.config.js` e `jsconfig.json` mapeiam `@` para `src/`. Importações entre diretórios usam `@/...`; arquivos do mesmo diretório podem usar `./...`.

`jsconfig.json` **não define `baseUrl`** (opção depreciada no TypeScript 6.0 e removida no 7.0). Com `paths` apenas, o TypeScript resolve `@/*` relativo ao próprio arquivo de configuração e o Vite usa `resolve.alias` no build.

---

## Fluxos principais

### Autenticação / sessão

1. `Login` / `Register` usam React Hook Form + Zod (`src/lib/schemas/auth-schema.js`) e chamam `useAuth().signIn` / `signUp`.
2. `auth.service` faz `POST /api/auth/login` ou `/register` com `{ auth: false }` (sem token).
3. No sucesso, `auth-context` persiste `token` e `user` no `localStorage` e atualiza o estado → `SocketProvider` abre a conexão autenticada.
4. `PrivateRoute` redireciona para `/login` quando não há `user`; `signOut` limpa `token` e `user`, desconectando o socket.

### Envio de mensagem

1. `MessageInput` → `useChatController` → `useSendMessage` → `messages.service.sendMessage(conversationId, { content, image })`, montando `FormData` (texto e/ou imagem).
2. O servidor persiste a mensagem e emite `newMessage` para a sala `conversation_<id>`, `conversationUpdated` para atualizar a sidebar e `unreadMessage` para os destinatários.
3. `useConversationSocket` deduplica a mensagem recebida pelo socket com a resposta HTTP antes de adicioná-la ao estado (`setMessages`).
4. `useOnlineStatus` reage a `userStatus`; `useConversationsSocket` atualiza última mensagem/não lidas; `useReadReceiptSocket` marca mensagens como lidas; `useFavoriteSocket` sincroniza favoritos.

### Leitura de mensagens

Ao abrir uma conversa, `GET /api/conversations/:id/messages` retorna as mensagens paginadas (20 por página) e o servidor marca como lidas emitindo `messagesRead`. O client também emite `markConversationRead` ao trocar de conversa; o servidor usa a identidade do token (`socket.userId`), não o payload. `loadMore` pagina mensagens antigas no `MessageList`.

### Erros

`http.request` lança `Error` com `message` (do JSON/texto da API), `status` e `data`. Hooks guardam `error` no estado e/ou `useChatController` dispara `showAlert(err.message, "error")`. Não há `console.error` no `src/`.

---

## Como adicionar um novo recurso

1. **Serviço**: crie/atualize `src/services/<recurso>.service.js` usando `http` de `./http.js`.
2. **Hook de dados**: crie `src/hooks/use-<recurso>.js` com `loading`, `error` e callbacks `useCallback`.
3. **Se for tempo real**: adicione a constante em `src/lib/socket-events.js` e um hook `use-<recurso>-socket.js` usando `useSocketEvent`.
4. **UI**: componentes específicos ficam em `src/pages/Chat/components/`; compartilhados em `src/components/`.
5. **Orquestração**: ligue tudo em `useChatController.js` e mantenha `Chat.jsx` apenas declarativo.
6. **Valide**: `npm run lint && npm run build`.

---

## Solução de problemas

| Sintoma | Causa provável / solução |
| --- | --- |
| Requisições falham com CORS | `CLIENT_URL` no `server/.env` precisa bater exatamente com a URL do Vite (ex.: `http://localhost:5173`) |
| Socket não conecta | Verifique `VITE_API_URL` e se o token JWT está em `localStorage` (`token`); o socket só conecta com token |
| Erro `Option 'baseUrl' is deprecated` na IDE | Já resolvido: `jsconfig.json` usa só `paths`; não readicione `baseUrl` |
| `The server does not support SSL connections` | É do Postgres no `server/`, não do client — veja `server/README.md` |
| `@/` não resolvido no editor | Confira se `jsconfig.json` está na raiz de `client/` e reinicie o servidor de linguagem da IDE |

---

## Licença

MIT — veja [`LICENSE`](../LICENSE).
