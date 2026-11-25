import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { env } from './env.js';
import { authRouter } from './routes/auth.js';

export function createApp() {
	const app = express();

	app.set('trust proxy', 1);
	app.use(helmet());
	app.use(
		cors({
			origin: env.FRONTEND_URL,
			credentials: true,
		}),
	);
	app.use(express.json());
	app.use(cookieParser());

	app.get('/api/health', (_req, res) => {
		res.json({ ok: true });
	});

	app.use('/api/auth', authRouter);

	app.use((_req, res) => {
		res.status(404).json({ error: 'not_found' });
	});

	const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
		console.error('[api] unhandled error:', error);
		res.status(500).json({ error: 'internal_error' });
	};
	app.use(errorHandler);

	return app;
}
