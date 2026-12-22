# ConnectFly

Aplicação de **chat em tempo real** com autenticação, conversas privadas, mensagens de texto e imagem, contador de não lidas, favoritos, presença online e perfil/avatar.

O projeto é dividido em dois packages independentes:

| Pasta     | Descrição                                                |
| --------- | -------------------------------------------------------- |
| `client/` | Front-end React (Vite)                                   |
| `server/` | API REST + Socket.IO (Node/Express/Sequelize/PostgreSQL) |

---

## Demonstração

<img src="" width="100%" alt="Imagem da tela de chat">

---

## Funcionalidades

- **Autenticação**: registro e login com JWT (expira em 7 dias), senha com bcrypt, sessão persistente no navegador e rota protegida.
- **Conversas**: criação por e-mail (evita duplicatas entre o mesmo par de usuários), lista ordenada por atividade, última mensagem, remoção da conversa do próprio usuário.
- **Mensagens**: envio de texto e/ou imagem (Cloudinary), paginação no back-end (20 por página), carregamento de mensagens antigas no front, marcação automática de leitura ao abrir a conversa.
- **Tempo real (Socket.IO)**: mensagens novas, atualização da lista de conversas, notificação de não lidas, confirmação de leitura, favoritos e status online/offline.
- **Favoritos**: alternar favorito por conversa com atualização em tempo real.
- **Usuários**: busca de novos usuários por nome/e-mail (excluindo já conectados), edição de nome/e-mail, upload/remoção de avatar, exclusão da própria conta.
- **Segurança**: helmet, CORS restrito a `CLIENT_URL`, rate limit (200 requisições / 10 min por IP), validação Zod, verificação de participação nas conversas (HTTP e socket) e checagem de titularidade em alterações de perfil.

---

## Stack

**Front-end (`client/`)**

- React 19 + Vite 7
- Material UI (MUI) + Emotion
- React Router 7
- React Hook Form + Zod
- Socket.IO Client
- ESLint

**Back-end (`server/`)**

- Node.js (ESM) + Express 5
- Sequelize 6 + PostgreSQL (`pg`)
- Sequelize CLI (migrations)
- Socket.IO 4
- JWT (`jsonwebtoken`) + bcrypt
- Zod
- Multer + `multer-storage-cloudinary` + Cloudinary
- Helmet, CORS, express-rate-limit
- Nodemon (dev)

---

## Início rápido

### Pré-requisitos

- Node.js 20+ (recomendado 22/24)
- PostgreSQL (com suporte a SSL, ou ajustar a config de DB para dev local — veja abaixo)
- Conta no Cloudinary (cloud name, API key, API secret)

### 1. Back-end

```bash
cd server
npm ci
cp .env.exemple .env
```

Preencha `server/.env`:

```env
APP_URL=http://localhost:3333
CLIENT_URL=http://localhost:5173
SECRET=uma_chave_secreta_forte
DATABASE_URL=postgres://usuario:senha@host:5432/connectfly?sslmode=require

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

> **Importante:** `SECRET`, `DATABASE_URL` e `CLIENT_URL` são obrigatórios — o servidor falha no boot se faltarem (`src/config/env.js`).
> Tanto o Sequelize quanto o `src/shared/config/config.json` exigem SSL na conexão. Se usar Postgres local sem SSL, desabilite `dialectOptions.ssl` nesses dois arquivos para desenvolvimento.

Rode as migrations e inicie:

```bash
npm run migrate
npm run dev
```

API em `http://localhost:3333`; Socket.IO no mesmo servidor.

### 2. Front-end

```bash
cd client
npm ci
cp .env.example .env
```

`client/.env`:

```env
VITE_API_URL=http://localhost:3333
```

```bash
npm run dev
```

Aplicação em `http://localhost:5173`.

---

## Scripts

### `server/package.json`

| Script                             | Descrição                                    |
| ---------------------------------- | -------------------------------------------- |
| `npm run dev`                      | Nodemon em `src/server.js`                   |
| `npm start`                        | `node src/server.js`                         |
| `npm run migrate`                  | Aplica migrations pendentes                  |
| `npm run migrate:undo`             | Reverte a última migration                   |
| `npm run migrate:status`           | Mostra status das migrations                 |
| `npm run migrate:create -- <nome>` | Gera nova migration                          |
| `npm run db:seed`                  | Executa seeds (`src/shared/database/seeds/`) |

### `client/package.json`

| Script            | Descrição                   |
| ----------------- | --------------------------- |
| `npm run dev`     | Vite dev server             |
| `npm run build`   | Build de produção (`dist/`) |
| `npm run preview` | Serve o build localmente    |
| `npm run lint`    | ESLint                      |

---

## Estrutura de pastas (resumida)

```txt
connectfly/
├── client/
│   ├── src/
│   │   ├── main.jsx               # bootstrap (ReactDOM)
│   │   ├── pages/                 # Login, Register, Chat
│   │   │   └── Chat/
│   │   │       ├── components/    # componentes do chat
│   │   │       └── hooks/         # useChatController
│   │   ├── components/            # componentes compartilhados
│   │   ├── context/               # auth, socket, alert
│   │   ├── services/              # http + serviços por recurso
│   │   ├── hooks/                 # hooks de dados e socket
│   │   ├── lib/                   # socket-events, schemas Zod
│   │   ├── routes/                # PrivateRoute
│   │   ├── theme/, utils/, assets/
│   ├── vite.config.js             # alias @ -> ./src
│   └── jsconfig.json
│
├── server/
│   ├── src/
│   │   ├── app.js                 # Express (middlewares, rotas, erro)
│   │   ├── server.js              # HTTP + setupSocket
│   │   ├── routes.js              # agregador de rotas
│   │   ├── config/env.js          # validação de env
│   │   ├── modules/
│   │   │   ├── auth/              # routes/controller/service/schema
│   │   │   ├── users/             # routes/controller/service/schema
│   │   │   └── chat/              # conversas, mensagens, favoritos
│   │   ├── shared/
│   │   │   ├── config/            # database, cloudinary, config.json (CLI)
│   │   │   ├── database/          # models, migrations, seeds
│   │   │   ├── errors/            # AppError, error-handler
│   │   │   ├── middlewares/       # auth, validate
│   │   │   ├── infra/             # upload (multer/cloudinary)
│   │   │   └── realtime/          # presence, events
│   │   └── socket/                # adaptador Socket.IO + handlers
│   └── .sequelizerc               # caminhos do sequelize-cli
```

Documentação detalhada:

- [`client/README.md`](./client/README.md)
- [`server/README.md`](./server/README.md)

---

## API (visão geral)

Autenticação: `Authorization: Bearer <token>` nas rotas protegidas.

| Método   | Rota                              | Descrição                                                                       |
| -------- | --------------------------------- | ------------------------------------------------------------------------------- |
| `POST`   | `/api/auth/register`              | Cria usuário                                                                    |
| `POST`   | `/api/auth/login`                 | Autentica e retorna `{ token, user }`                                           |
| `GET`    | `/api/user`                       | Lista usuários elegíveis para nova conversa (paginado, `?page=&limit=&search=`) |
| `GET`    | `/api/user/:id`                   | Detalhes do usuário                                                             |
| `PUT`    | `/api/user/:id`                   | Atualiza nome/e-mail (somente o próprio usuário)                                |
| `DELETE` | `/api/user/:id`                   | Exclui conta (somente o próprio usuário)                                        |
| `PATCH`  | `/api/user/:id/avatar`            | Upload de avatar (campo `avatar`)                                               |
| `GET`    | `/api/conversations`              | Lista conversas do usuário                                                      |
| `POST`   | `/api/conversations`              | Cria (ou retorna existente) conversa por `{ email }`                            |
| `DELETE` | `/api/conversations/:id`          | Remove a conversa do usuário atual                                              |
| `GET`    | `/api/conversations/:id/messages` | Mensagens paginadas + marca não lidas como lidas                                |
| `POST`   | `/api/conversations/:id/messages` | Envia mensagem (`content` e/ou `image`)                                         |
| `PATCH`  | `/api/conversations/:id/favorite` | Alterna favorito                                                                |

> `/api/users` é mantido como alias de `/api/user` para compatibilidade.

---

## Eventos Socket.IO

Handshake: `auth: { token }` (mesmo JWT da API). Salas: `user_<id>` e `conversation_<id>`.

| Direção          | Evento                                   | Finalidade                                       |
| ---------------- | ---------------------------------------- | ------------------------------------------------ |
| Cliente → Server | `joinUser`                               | Compatibilidade / atualiza presença              |
| Cliente → Server | `joinConversation` / `leaveConversation` | Entrar/sair da sala (valida participação)        |
| Cliente → Server | `markConversationRead`                   | Marca mensagens como lidas (usa `socket.userId`) |
| Server → Cliente | `newMessage`                             | Nova mensagem na sala da conversa                |
| Server → Cliente | `conversationUpdated`                    | Atualiza última mensagem na sidebar              |
| Server → Cliente | `unreadMessage`                          | Notifica destinatários                           |
| Server → Cliente | `messagesRead`                           | Confirma leitura                                 |
| Server → Cliente | `toggleFavorite`                         | Favorito alterado                                |
| Server → Cliente | `userStatus`                             | Usuário online/offline                           |

---

## Licença

MIT — veja [`LICENSE`](./LICENSE).
