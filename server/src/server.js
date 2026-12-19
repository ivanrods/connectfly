import "./config/env.js";
import http from "http";
import app from "./app.js";
import { setupSocket } from "./socket/index.js";
import { env } from "./config/env.js";

const server = http.createServer(app);

setupSocket(server);

server.listen(env.port, () => console.log(`Server rodando na porta ${env.port}`));
