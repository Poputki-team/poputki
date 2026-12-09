import { Router } from 'express';

import { prisma } from '../../infrastructure/prisma/prisma.js';
import { requireAuth } from '../../common/middleware/require-auth.js';
import { UpdateProfileSchema } from './users.schemas.js';

export const usersRouter = Router();

function publicUser(user: {
    id: string;
    vkId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    phone: string | null;
    vkUrl: string | null;
    bank: string | null;
    createdAt: Date;
}) {
    return {
        id: user.id,
        vkId: user.vkId,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        vkUrl: user.vkUrl,
        bank: user.bank,
        createdAt: user.createdAt.toISOString(),
    };
}

usersRouter.get('/me', requireAuth, (_request, response) => {
    response.status(200).json({ user: publicUser(response.locals.user) });
});

usersRouter.patch('/me', requireAuth, async (request, response, next) => {
    try {
        const parsed = UpdateProfileSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте поля профиля',
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const currentUser = response.locals.user;

        const data = {
            ...(parsed.data.firstName !== undefined && {
                firstName: parsed.data.firstName,
            }),
            ...(parsed.data.lastName !== undefined && {
                lastName: parsed.data.lastName,
            }),
            ...(parsed.data.phone !== undefined && {
                phone: parsed.data.phone,
            }),
            ...(parsed.data.vkUrl !== undefined && {
                vkUrl: parsed.data.vkUrl,
            }),
            ...(parsed.data.bank !== undefined && {
                bank: parsed.data.bank,
            }),
        };

        const updatedUser = await prisma.user.update({
            where: { id: currentUser.id },
            data,
        });

        response.status(200).json({ user: publicUser(updatedUser) });
    } catch (error) {
        next(error);
    }
});