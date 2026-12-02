import { createServer } from 'node:http';

import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();
const server = createServer(app);

server.listen(env.PORT, () => {
    console.log(
        `Poputki API is running on http://localhost:${env.PORT}`
    );
});

function shutdown(signal: string) {
    console.log(`${signal} received.`);

    server.close((error) => {
        if (error) {
            console.error('Failed to close server', error);
            process.exit(1);
        }

        process.exit(0);
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));