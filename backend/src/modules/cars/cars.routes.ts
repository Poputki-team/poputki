import { Router } from 'express';
import { Prisma } from '@prisma/client';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import { CarInputSchema, CarPatchSchema } from './cars.schemas.js';

export const carsRouter = Router();

carsRouter.use(requireAuth);

carsRouter.get('/me', async (_request, response, next) => {
    try {
        const user = response.locals.user;

        const cars = await prisma.car.findMany({
            where: { ownerId: user.id },
            orderBy: { createdAt: 'desc' },
        });

        response.status(200).json({ cars });
    } catch (error) {
        next(error);
    }
});

carsRouter.post('/', async (request, response, next) => {
    try {
        const parsed = CarInputSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные автомобиля',
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const user = response.locals.user;

        const car = await prisma.car.create({
            data: {
                make: parsed.data.make,
                model: parsed.data.model,
                color: parsed.data.color,
                year: parsed.data.year ?? null,
                ownerId: user.id,
            },
        });

        response.status(201).json({ car });
    } catch (error) {
        next(error);
    }
});

carsRouter.patch('/:id', async (request, response, next) => {
    try {
        const parsed = CarPatchSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные автомобиля',
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const user = response.locals.user;

        const car = await prisma.car.update({
            where: {
                id: request.params.id,
                ownerId: user.id,
            },
            data: {
                ...(parsed.data.make !== undefined && {
                    make: parsed.data.make,
                }),
                ...(parsed.data.model !== undefined && {
                    model: parsed.data.model,
                }),
                ...(parsed.data.color !== undefined && {
                    color: parsed.data.color,
                }),
                ...(parsed.data.year !== undefined && {
                    year: parsed.data.year,
                }),
            },
        });

        response.status(200).json({ car });
    } catch (error) {
        next(error);
    }
});

carsRouter.delete('/:id', async (request, response, next) => {
    try {
        const user = response.locals.user;

        await prisma.car.delete({
            where: {
                id: request.params.id,
                ownerId: user.id,
            },
        });

        response.status(204).send();
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2025'
        ) {
            response.status(404).json({
                error: {
                    code: 'CAR_NOT_FOUND',
                    message: 'Автомобиль не найден',
                },
            });
            return;
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2003'
        ) {
            response.status(409).json({
                error: {
                    code: 'CAR_IN_USE',
                    message: 'Нельзя удалить автомобиль, используемый в поездке или шаблоне',
                },
            });
            return;
        }

        next(error);
    }
});