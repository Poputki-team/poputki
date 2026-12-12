import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppError } from '../src/common/errors/AppError.js';
import { errorHandler } from '../src/common/errors/ErrorHandler.js';

function createResponse() {
    const response = {
        status: vi.fn(),
        json: vi.fn(),
    };
    response.status.mockReturnValue(response);
    response.json.mockReturnValue(response);

    return response;
}

function runHandler(error: unknown) {
    const response = createResponse();
    const next = vi.fn() as unknown as NextFunction;

    errorHandler(
        error,
        {} as Request,
        response as unknown as Response,
        next,
    );

    return { response, next };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('AppError', () => {
    it('сохраняет статус, код и детали ошибки', () => {
        const details = { field: 'phone' };
        const error = new AppError(400, 'VALIDATION_ERROR', 'Некорректные данные', details);

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe('AppError');
        expect(error.statusCode).toBe(400);
        expect(error.code).toBe('VALIDATION_ERROR');
        expect(error.message).toBe('Некорректные данные');
        expect(error.details).toBe(details);
    });
});

describe('errorHandler', () => {
    it('возвращает код и сообщение AppError вместе с деталями', () => {
        const { response, next } = runHandler(
            new AppError(404, 'NOT_FOUND', 'Не найдено', { id: 'ride-1' }),
        );

        expect(response.status).toHaveBeenCalledWith(404);
        expect(response.json).toHaveBeenCalledWith({
            error: {
                code: 'NOT_FOUND',
                message: 'Не найдено',
                details: { id: 'ride-1' },
            },
        });
        expect(next).not.toHaveBeenCalled();
    });

    it('не добавляет details, если они не заданы', () => {
        const { response } = runHandler(new AppError(401, 'UNAUTHORIZED', 'Нужен вход'));

        expect(response.json).toHaveBeenCalledWith({
            error: {
                code: 'UNAUTHORIZED',
                message: 'Нужен вход',
            },
        });
    });

    it('скрывает детали неизвестной ошибки и возвращает 500', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { response } = runHandler(new Error('Секретная ошибка базы'));

        expect(consoleError).toHaveBeenCalled();
        expect(response.status).toHaveBeenCalledWith(500);
        expect(response.json).toHaveBeenCalledWith({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Внутренняя ошибка сервера',
            },
        });
    });
});
