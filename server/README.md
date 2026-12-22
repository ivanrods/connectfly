# ConnectFly — Server

API REST + servidor Socket.IO do ConnectFly. Responsável por autenticação, persistência (PostgreSQL via Sequelize), upload de imagens (Cloudinary) e todo o estado/tempo real do chat.

Veja também o [README geral](../README.md) e o [README do client](../client/README.md).

---

## Stack

- **Node.js (ESM)** + **Express 5**
- **Sequelize 6** + **PostgreSQL** + **Sequelize CLI**
- **Socket.IO 4**
- **JWT** (`jsonwebtoken`) + **bcryptjs**
- **Zod** (validação de entrada)
- **Multer** + `multer-storage-cloudinary` (upload)
- **Helmet**, **CORS**, **express-rate-limit**
- **Nodemon** (desenvolvimento)

---

## Como rodar

```bash
cd server
npm ci
cp .env.exemple .env
# edite .env
npm run migrate
npm run dev
```

Servidor sobe em `PORT` (padrão `3333`), servindo HTTP e Socket.IO no mesmo processo (`src/server.js`).

### Variáveis de ambiente (`server/.env`)

| Variável | Obrigatória | Uso |
| --- | --- | --- |
| `SECRET` | ✅ | Assinatura/verificação do JWT |
| `DATABASE_URL` | ✅ | Conexão PostgreSQL (usada pelo runtime e pelo sequelize-cli) |
| `CLIENT_URL` | ✅ | Origem permitida no CORS (HTTP e Socket.IO) |
| `PORT` | ❌ | Porta HTTP (padrão `3333`) |
| `CLOUDINARY_CLOUD_NAME` | ⚠️ para upload | Cloudinary |
| `CLOUDINARY_API_KEY` | ⚠️ para upload | Cloudinary |
| `CLOUDINARY_API_SECRET` | ⚠️ para upload | Cloudinary |
| `APP_URL` | ❌ | Reservada/uso auxiliar |

`src/config/env.js` valida `SECRET`, `DATABASE_URL` e `CLIENT_URL` no bootstrap e lança erro imediatamente se alguma faltar.

> **SSL do PostgreSQL:** `src/shared/config/database.js` e `src/shared/config/config.json` habilitam `dialectOptions.ssl` (`require: true`, `rejectUnauthorized: false`). Para Postgres local sem SSL, desative essa opção nos dois arquivos; caso contrário você verá `The server does not support SSL connections`.

---

## Scripts

| Script | Comando | Descrição |
| --- | --- | --- |
| `dev` | `nodemon src/server.js` | Dev com reload |
| `start` | `node src/server.js` | Produção |
| `migrate` | `npx sequelize-cli db:migrate` | Aplica migrations |
| `migrate:undo` | `npx sequelize-cli db:migrate:undo` | Reverte última migration |
| `migrate:status` | `npx sequelize-cli db:migrate:status` | Status das migrations |
| `migrate:create` | `npx sequelize-cli migration:generate --name` | Cria migration |
| `db:seed` | `npx sequelize-cli db:seed:all` | Executa seeds |

`.sequelizerc` (CommonJS, na raiz) aponta para:
- `config`: `src/shared/config/config.json`
- `migrations`: `src/shared/database/migrations`
- `models`: `src/shared/database/models`
- `seeders`: `src/shared/database/seeds`

Não renomeie migrations já aplicadas: o sequelize-cli registra o nome do arquivo na tabela `SequelizeMeta`.

---

## Arquitetura

Organização **modular por domínio**, com camada de serviço e infraestrutura compartilhada:

- `src/app.js` — configuração do Express (CORS, JSON, Helmet, rate limit, rotas, error handler).
- `src/server.js` — cria o `http.Server`, chama `setupSocket(server)` e escuta em `env.port`.
- `src/routes.js` — agregador das rotas dos módulos.
- `src/config/env.js` — validação e exportação de configuração de ambiente.
- `src/modules/<domínio>/` — cada módulo agrupa:
  - `*.routes.js`: endpoints + middlewares (`authenticateToken`, `validate`, upload)
  - `*.controller.js`: fino — lê `req`, chama service, monta `res`/emite eventos
  - `*.service.js`: regras de negócio + acesso ao banco
  - `*.schema.js`: schemas Zod
- `src/shared/`:
  - `config/`: `database.js`, `cloudinary.js`, `config.json` (CLI)
  - `database/`: `models/` (inclui `index.js` com todas as associações), `migrations/`, `seeds/`
  - `errors/`: `AppError` + `errorHandler`
  - `middlewares/`: `authenticate-token.js`, `validate.js`
  - `infra/`: `upload.js` (Multer + CloudinaryStorage)
  - `realtime/`: `presence.js` (estado de online), `events.js` (constantes de eventos)
- `src/socket/`: adaptador Socket.IO — `index.js` (auth do handshake e conexões), `presence.handler.js`, `chat.handler.js`. Os handlers chamam services do módulo `chat`; nenhum service importa o socket.

### Estrutura de pastas

```txt
server/
├── .sequelizerc
├── .env.exemple
├── package.json
└── src/
    ├── app.js
    ├── server.js
    ├── routes.js
    ├── config/
    │   └── env.js
    ├── modules/
    │   ├── auth/       { auth.routes, auth.controller, auth.service, auth.schema }
    │   ├── users/      { users.routes, users.controller, users.service, users.schema }
    │   └── chat/       { chat.routes, chat.schema,
    │                     conversations.{controller,service},
    │                     messages.{controller,service},
    │                     favorites.{controller,service} }
    ├── shared/
    │   ├── config/     { database.js, cloudinary.js, config.json }
    │   ├── database/
    │   │   ├── models/     { index.js, user.js, conversation.js,
    │   │   │                 conversation-user.js, message.js }
    │   │   ├── migrations/
    │   │   └── seeds/
    │   ├── errors/     { AppError.js, error-handler.js }
    │   ├── middlewares/{ authenticate-token.js, validate.js }
    │   ├── infra/      { upload.js }
    │   └── realtime/   { presence.js, events.js }
    └── socket/
        ├── index.js
        ├── presence.handler.js
        └── chat.handler.js
```

---

## Middlewares e tratamento de erros

- **CORS**: `origin: CLIENT_URL`, `credentials: true` (HTTP e socket).
- **Helmet**: cabeçalhos de segurança.
- **Rate limit**: 200 requisições por IP a cada 10 minutos (`standardHeaders: true`).
- **Autenticação**: `authenticateToken` lê `Authorization: Bearer <token>`, verifica JWT com `env.secret` e popula `req.user`. Erro → `401`.
- **Validação**: `validate(schema, source = "body")` usa `safeParse` e encaminha `ZodError` para o error handler → `400` com `{ message: "Dados inválidos", errors: [...] }`.
- **Error handler** (`src/shared/errors/error-handler.js`), registrado por último em `app.js`:
  - `AppError` → `statusCode` + `{ message, errors? }`
  - `ZodError` → `400`
  - `SequelizeUniqueConstraintError` → `409` (`"Este email já está em uso"`)
  - demais → `500` (`"Erro interno do servidor"`, com log no servidor)

Express 5 encaminha automaticamente promessas rejeitadas dos handlers async para o error handler, então não há `try/catch` repetido nos controllers.

---

## Modelo de dados

Associações centralizadas em `src/shared/database/models/index.js`.

| Model | Tabela | Campos principais | Relações |
| --- | --- | --- | --- |
| `User` | `users` | `id` (UUID), `name`, `email` (único), `password`, `avatar`, `avatarPublicId` | `belongsToMany(Conversation)` via `ConversationUser`; `hasMany(Message)` como `sentMessages` |
| `Conversation` | `conversations` | `id` (UUID), timestamps | `belongsToMany(User)`; `hasMany(ConversationUser)`; `hasMany(Message)` (inclui alias `unreadMessages`) |
| `ConversationUser` | `conversation_users` | `id`, `role` (`member`), `favorite` (bool), FKs | tabela de junção com índice único `(userId, conversationId)` |
| `Message` | `messages` | `id` (UUID), `content`, `imageUrl`, `imagePublicId`, `isRead`, `conversationId`, `senderId` | `belongsTo(Conversation)`; `belongsTo(User, as: "sender")` |

Migrations versionadas em `src/shared/database/migrations/` (`init-schema` e `reconcile-schema`), com FKs `ON DELETE CASCADE` e índices em `messages` e `conversation_users`.

---

## API REST

Todas as respostas de erro seguem `{ message }` (com `errors` opcional para Zod). Rotas protegidas exigem `Authorization: Bearer <token>`.

### Auth (`/api/auth`)

| Método | Rota | Body | Resposta |
| --- | --- | --- | --- |
| `POST` | `/register` | `{ name, email, password }` | `201 { message }`; `409` se e-mail em uso |
| `POST` | `/login` | `{ email, password }` | `200 { message, token, user: { id, name, email, avatar } }`; `401` se inválido |

Validação: `name` mín. 2 caracteres, `email` válido, `password` mín. 6. Senha hasheada com bcrypt (10 rounds); JWT `{ id }` com expiração de `7d`.

### Usuários (`/api/user` e alias `/api/users`)

| Método | Rota | Descrição | Resposta |
| --- | --- | --- | --- |
| `GET` | `/` | Lista usuários ainda não conectados ao usuário autenticado. Query: `page`, `limit`, `search` (nome/e-mail, `iLike`) | `200 { users, hasMore, total }` |
| `GET` | `/:id` | Busca usuário por ID | `200` objeto do usuário; `404` se não existir |
| `PUT` | `/:id` | Atualiza `name`/`email`. **Somente o próprio usuário** | `200 { message, user }`; `403` se outro ID |
| `DELETE` | `/:id` | Exclui a conta. **Somente o próprio usuário** | `200 { message }`; `403` se outro ID |
| `PATCH` | `/:id/avatar` | Upload de imagem (campo `avatar`, `multipart/form-data`). **Somente o próprio usuário**; apaga avatar antigo no Cloudinary | `200 { message, avatar }` |

### Conversas e mensagens (`/api/conversations`)

Todas as rotas exigem autenticação.

| Método | Rota | Body/Query | Resposta |
| --- | --- | --- | --- |
| `GET` | `/` | — | `200` array de conversas com `unreadCount`, `favorite`, última mensagem e `isOnline` por participante |
| `POST` | `/` | `{ email }` | `201` nova conversa ou `200` conversa já existente entre os dois usuários; `400` se mesmo usuário/email ausente; `404` se e-mail não existe |
| `DELETE` | `/:id` | — | `200 { message }`; remove apenas o vínculo do usuário atual (`404` se não participa) |
| `GET` | `/:id/messages` | `?page=1&limit=20` | `200 { messages, page, totalPages, totalMessages }`; marca como lidas as mensagens recebidas e emite `messagesRead` |
| `POST` | `/:id/messages` | `content` e/ou `image` (`multipart/form-data`, campo `image`) | `201` mensagem completa (com `sender`); emite eventos de socket; `400` se vazia; `403` se não participa |
| `PATCH` | `/:id/favorite` | — | `200 { favorite }`; emite `toggleFavorite`; `404` se não participa |

**Upload**: Multer + CloudinaryStorage, pasta `uploads`, formatos `jpg|png|jpeg|webp`, transformação `500x500 crop: limit`. Ambos avatar e imagem de mensagem guardam `url` e `publicId` para permitir remoção posterior.

---

## Tempo real (Socket.IO)

Autenticação no handshake: `socket.io-client` envia `auth: { token }`. Token inválido/ausente → `socket.disconnect()`.

**Salas**
- `user_<id>`: cada conexão entra na sala do próprio usuário autenticado (no connect).
- `conversation_<id>`: entrada via `joinConversation` **após validar participação** no banco (`assertConversationParticipant`).

**Eventos** (constantes em `src/shared/realtime/events.js`)

| Direção | Evento | Payload | Comportamento |
| --- | --- | --- | --- |
| Cliente → Server | `joinUser` | (ignorado) | Compatibilidade; reemite snapshot de presença para o `socket.userId` |
| Cliente → Server | `joinConversation` | `conversationId` | Valida membro antes de entrar na sala |
| Cliente → Server | `leaveConversation` | `conversationId` | Sai da sala |
| Cliente → Server | `markConversationRead` | `{ conversationId }` | Usa **`socket.userId`** (não confia no payload) e chama `messages.service.markConversationAsRead` |
| Server → Cliente | `newMessage` | mensagem completa | Emitido para `conversation_<id>` |
| Server → Cliente | `conversationUpdated` | `{ conversationId, lastMessage }` | Broadcast geral (`io.emit`) para atualizar a sidebar |
| Server → Cliente | `unreadMessage` | `{ conversationId, senderId }` | Emitido para `user_<destinatário>` |
| Server → Cliente | `messagesRead` | `{ conversationId, messageIds, readBy }` | Emitido para `conversation_<id>` e para `user_<remetente>` (separado por remetente) |
| Server → Cliente | `toggleFavorite` | `{ conversationId, favorite, userId }` | Broadcast geral (`io.emit`) |
| Server → Cliente | `userStatus` | `{ userId, isOnline }` | Emitido aos parceiros de conversa no connect/disconnect |

**Presença**: `src/shared/realtime/presence.js` mantém `Map<userId, Set<socketId>>`; o usuário fica offline só quando sua última conexão fecha. A mesma leitura (`getOnlineUsers`) é usada por `GET /api/conversations` para marcar `isOnline`.

**Regra única de leitura**: `messages.service.markConversationAsRead` é usada tanto pelo `GET /:id/messages` quanto pelo evento `markConversationRead` — sem duplicação de lógica entre HTTP e socket.

---

## Boas práticas / pontos de atenção

- Não exponha `.env`; use `.env.exemple` como modelo.
- Ao adicionar um campo/tabela, crie uma migration nova (`npm run migrate:create -- <nome>`) em vez de editar migrations já aplicadas.
- Ao criar regras de negócio, coloque-as no `service` do módulo para que HTTP e socket possam reutilizá-las.
- Controllers devem permanecer finos e não acessar `getIO()` antes de a mutação no banco terminar.
- Em ambiente local com Postgres sem SSL, ajuste `src/shared/config/database.js` e `src/shared/config/config.json`.
