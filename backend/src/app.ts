import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';

import { env } from './config/env.js';
import { errorHandler } from './common/errors/ErrorHandler.js';
import { notFoundHandler } from './common/middleware/notFound.js';
import { healthRouter } from './modules/health/health.routes.js';
import { citiesRouter } from './modules/cities/cities.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { carsRouter } from './modules/cars/cars.routes.js';
import { ridesRouter } from './modules/rides/rides.router.js';
import { passengerRequestsRouter } from './modules/passenger-requests/passenger-requests.router.js';
import { feedRouter } from './modules/feed/feed.router.js';
import { rideTemplatesRouter } from './modules/ride-templates/ride-templates.router.js';

export function createApp() {
    const app = express();

    app.disable('x-powered-by');

    app.use(
        helmet({
            crossOriginResourcePolicy: {
                policy: 'cross-origin',
            },
        })
    );

    app.use(
        cors({
            origin: env.CORS_ORIGIN,
            credentials: true,
        })
    );

    app.use(
        rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 100,
            standardHeaders: true,
            legacyHeaders: false,
        })
    );

    app.use(express.json({ limit: '1mb' }));
    app.use(cookieParser());

    app.get('/api', (_request, response) => {
        response.status(200).json({
            service: 'poputki-api',
            version: '0.1.0',
        });
    });

    app.use('/api/health', healthRouter);

    app.use('/api/cities', citiesRouter);

    app.use('/api/auth', authRouter);

    app.use('/api/users', usersRouter);

    app.use('/api/cars', carsRouter);

    app.use('/api/rides', ridesRouter);

    app.use('/api/passenger-requests', passengerRequestsRouter);

    app.use('/api/feed', feedRouter);

    app.use('/api/ride-templates', rideTemplatesRouter);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}