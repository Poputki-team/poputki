import { Router } from 'express';
import { HealthResponseSchema } from '@poputki/shared';

export const healthRouter = Router();

healthRouter.get('/', (_request, response) => {
    const body = HealthResponseSchema.parse({
        status: 'ok',
        service: 'poputki-api',
        timestamp: new Date().toISOString(),
    });

    response.status(200).json(body);
});