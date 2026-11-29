import { criarApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const { app, atendimento } = criarApp({ config });

// Aplica o fim do expediente (descarte das senhas que sobraram) mesmo sem requisições.
setInterval(() => atendimento.aplicarExpediente(), 60 * 1000).unref();

const server = app.listen(config.port, () => {
  console.log(`nassauTickets API em http://localhost:${config.port} (expediente imposto: ${config.enforceOfficeHours})`);
});

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => server.close(() => process.exit(0)));
}
