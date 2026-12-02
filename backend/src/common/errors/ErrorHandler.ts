import type { ErrorRequestHandler } from 'express';
import { AppError } from './AppError.js';

export const errorHandler: ErrorRequestHandler = (
    error,
    _request,
    response,
    _next
) => {
    if (error instanceof AppError) {
        response.status(error.statusCode).json({
            error: {
                code: error.code,
                message: error.message,
                ...(error.details !== undefined
                    ? { details: error.details }
                    : {}),
            },
        });

        return;
    }

    console.error(error);

    response.status(500).json({
        error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Внутренняя ошибка сервера',
        },
    });
};