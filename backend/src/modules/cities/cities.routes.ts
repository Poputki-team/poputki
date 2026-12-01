import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../infrastructure/prisma/prisma.js';

const querySchema = z.object({
    q: z.string().trim().min(2, 'Введите минимум 2 символа').max(100),
    limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const citiesRouter = Router();

citiesRouter.get('/', async (request, response) => {
    const parsed = querySchema.safeParse(request.query);

    if (!parsed.success) {
        response.status(400).json({
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Некорректные параметры поиска',
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                })),
            },
        });
        return;
    }

    const { q, limit } = parsed.data;

    const cities = await prisma.city.findMany({
        where: {
            OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { region: { contains: q, mode: 'insensitive' } },
                { municipality: { contains: q, mode: 'insensitive' } },
            ],
        },
        select: {
            id: true,
            name: true,
            type: true,
            region: true,
            municipality: true,
            latitude: true,
            longitude: true,
        },
        orderBy: [{ name: 'asc' }, { region: 'asc' }],
        take: limit,
    });

    response.status(200).json({ cities });
});