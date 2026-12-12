import { describe, expect, it } from 'vitest';

import {
    CreatePassengerRequestSchema,
    PassengerRequestSearchSchema,
    UpdatePassengerRequestSchema,
} from '../src/modules/passenger-requests/passenger-requests.schemas.js';
import { CreateRideSchema, RideSearchSchema, UpdateRideSchema } from '../src/modules/rides/rides.schemas.js';
import {
    CreateRideTemplateSchema,
    PublishRideTemplateSchema,
    UpdateRideTemplateSchema,
} from '../src/modules/ride-templates/ride-templates.schemas.js';
import { UpdateProfileSchema } from '../src/modules/users/users.schemas.js';
import {
    VkExchangeInputSchema,
    VkTokenResponseSchema,
    VkUserInfoResponseSchema,
} from '../src/modules/auth/vk.schemas.js';

describe('CreateRideSchema', () => {
    const valid = {
        fromCityId: 'city-yugo',
        toCityId: 'city-perm',
        departureAt: '2026-12-05T08:10:00+03:00',
        price: '500',
        seatsTotal: 3,
        description: 'Утренний рейс',
        amenities: ['кондиционер'],
    };

    it('принимает корректную поездку и подставляет пустые удобства', () => {
        const result = CreateRideSchema.parse({
            fromCityId: 'city-yugo',
            toCityId: 'city-perm',
            departureAt: '2026-12-05T08:10:00+03:00',
            price: '500',
            seatsTotal: 3,
        });

        expect(result.amenities).toEqual([]);
        expect(result.description).toBeUndefined();
    });

    it('отклоняет совпадающие города отправления и прибытия', () => {
        expect(
            CreateRideSchema.safeParse({ ...valid, toCityId: valid.fromCityId }).success,
        ).toBe(false);
    });

    it('отклоняет цену больше 20 000 и нечисловую цену', () => {
        expect(CreateRideSchema.safeParse({ ...valid, price: '20001' }).success).toBe(false);
        expect(CreateRideSchema.safeParse({ ...valid, price: 'дорого' }).success).toBe(false);
    });

    it('ограничивает количество мест диапазоном 1–6', () => {
        expect(CreateRideSchema.safeParse({ ...valid, seatsTotal: 0 }).success).toBe(false);
        expect(CreateRideSchema.safeParse({ ...valid, seatsTotal: 7 }).success).toBe(false);
        expect(CreateRideSchema.safeParse({ ...valid, seatsTotal: 6 }).success).toBe(true);
    });

    it('требует дату со смещением часового пояса', () => {
        expect(CreateRideSchema.safeParse({ ...valid, departureAt: '2026-12-05' }).success).toBe(
            false,
        );
    });
});

describe('UpdateRideSchema', () => {
    it('требует хотя бы одно поле для изменения', () => {
        expect(UpdateRideSchema.safeParse({}).success).toBe(false);
        expect(UpdateRideSchema.safeParse({ price: '750' }).success).toBe(true);
    });
});

describe('RideSearchSchema', () => {
    it('подставляет значения по умолчанию и приводит строки к числам', () => {
        expect(RideSearchSchema.parse({})).toMatchObject({ limit: 20, offset: 0 });
        expect(RideSearchSchema.parse({ limit: '10', offset: '5' })).toMatchObject({
            limit: 10,
            offset: 5,
        });
    });

    it('отклоняет некорректную дату и лимит вне диапазона', () => {
        expect(RideSearchSchema.safeParse({ date: '05.12.2026' }).success).toBe(false);
        expect(RideSearchSchema.safeParse({ limit: '51' }).success).toBe(false);
        expect(RideSearchSchema.safeParse({ offset: '-1' }).success).toBe(false);
    });
});

describe('CreatePassengerRequestSchema', () => {
    const valid = {
        fromCityId: 'city-yugo',
        toCityId: 'city-perm',
        departureFrom: '2026-12-05T08:10:00+03:00',
    };

    it('принимает минимальное объявление', () => {
        expect(CreatePassengerRequestSchema.safeParse(valid).success).toBe(true);
    });

    it('отклоняет одинаковые города и обратный диапазон времени', () => {
        expect(
            CreatePassengerRequestSchema.safeParse({ ...valid, toCityId: 'city-yugo' }).success,
        ).toBe(false);
        expect(
            CreatePassengerRequestSchema.safeParse({
                ...valid,
                departureFrom: '2026-12-05T10:00:00+03:00',
                departureTo: '2026-12-05T09:00:00+03:00',
            }).success,
        ).toBe(false);
    });

    it('отклоняет цену больше 20 000', () => {
        expect(
            CreatePassengerRequestSchema.safeParse({ ...valid, price: '20001' }).success,
        ).toBe(false);
    });
});

describe('UpdatePassengerRequestSchema', () => {
    it('требует хотя бы одно поле и валидирует статус', () => {
        expect(UpdatePassengerRequestSchema.safeParse({}).success).toBe(false);
        expect(UpdatePassengerRequestSchema.safeParse({ status: 'ACTIVE' }).success).toBe(true);
        expect(UpdatePassengerRequestSchema.safeParse({ status: 'UNKNOWN' }).success).toBe(false);
    });
});

describe('PassengerRequestSearchSchema', () => {
    it('подставляет значения по умолчанию', () => {
        expect(PassengerRequestSearchSchema.parse({})).toMatchObject({ limit: 20, offset: 0 });
    });
});

describe('CreateRideTemplateSchema', () => {
    const valid = {
        fromCityId: 'city-yugo',
        toCityId: 'city-perm',
        price: '500',
        seatsTotal: 3,
        departureTime: '10:15',
        fromPoint: 'школа',
        toPoint: 'Гознак',
    };

    it('принимает корректный шаблон и подставляет пустые удобства', () => {
        const result = CreateRideTemplateSchema.parse(valid);

        expect(result.amenities).toEqual([]);
    });

    it('отклоняет некорректное время и пустые точки маршрута', () => {
        expect(
            CreateRideTemplateSchema.safeParse({ ...valid, departureTime: '9:15' }).success,
        ).toBe(false);
        expect(CreateRideTemplateSchema.safeParse({ ...valid, fromPoint: '  ' }).success).toBe(
            false,
        );
    });

    it('отклоняет одинаковые города и цену больше 20 000', () => {
        expect(
            CreateRideTemplateSchema.safeParse({ ...valid, toCityId: 'city-yugo' }).success,
        ).toBe(false);
        expect(CreateRideTemplateSchema.safeParse({ ...valid, price: '20001' }).success).toBe(
            false,
        );
    });
});

describe('UpdateRideTemplateSchema', () => {
    it('требует хотя бы одно поле и проверяет города при совместном изменении', () => {
        expect(UpdateRideTemplateSchema.safeParse({}).success).toBe(false);
        expect(
            UpdateRideTemplateSchema.safeParse({
                fromCityId: 'city-perm',
                toCityId: 'city-perm',
            }).success,
        ).toBe(false);
        expect(UpdateRideTemplateSchema.safeParse({ isActive: false }).success).toBe(true);
    });
});

describe('PublishRideTemplateSchema', () => {
    it('требует дату со смещением часового пояса', () => {
        expect(PublishRideTemplateSchema.safeParse({ departureAt: '2026-12-05T08:10:00+03:00' }).success).toBe(
            true,
        );
        expect(PublishRideTemplateSchema.safeParse({ departureAt: '2026-12-05' }).success).toBe(
            false,
        );
    });
});

describe('UpdateProfileSchema', () => {
    it('обрезает пробелы и принимает частичное обновление', () => {
        expect(UpdateProfileSchema.parse({ firstName: '  Иван  ' }).firstName).toBe('Иван');
    });

    it('требует хотя бы одно поле', () => {
        expect(UpdateProfileSchema.safeParse({}).success).toBe(false);
    });

    it('отклоняет некорректную ссылку и слишком длинный телефон', () => {
        expect(UpdateProfileSchema.safeParse({ vkUrl: 'not-a-url' }).success).toBe(false);
        expect(UpdateProfileSchema.safeParse({ phone: '1'.repeat(21) }).success).toBe(false);
    });

    it('разрешает очистить необязательные поля через null', () => {
        const result = UpdateProfileSchema.parse({ vkUrl: null, phone: null, bank: null });

        expect(result).toEqual({ vkUrl: null, phone: null, bank: null });
    });
});

describe('VK schemas', () => {
    it('проверяет входные данные обмена кода на токен', () => {
        const valid = {
            code: 'code',
            state: 'a'.repeat(32),
            device_id: 'device',
            code_verifier: 'b'.repeat(43),
        };

        expect(VkExchangeInputSchema.safeParse(valid).success).toBe(true);
        expect(VkExchangeInputSchema.safeParse({ ...valid, state: 'short' }).success).toBe(false);
        expect(VkExchangeInputSchema.safeParse({ ...valid, code_verifier: 'short' }).success).toBe(
            false,
        );
    });

    it('принимает user_id как строку и как число', () => {
        expect(
            VkTokenResponseSchema.safeParse({
                access_token: 'token',
                user_id: '123',
                state: 'state',
            }).success,
        ).toBe(true);
        expect(
            VkTokenResponseSchema.safeParse({
                access_token: 'token',
                user_id: 123,
                state: 'state',
            }).success,
        ).toBe(true);
    });

    it('подставляет пустые имя и фамилию, если VK их не вернул', () => {
        const result = VkUserInfoResponseSchema.parse({ user: { user_id: 123 } });

        expect(result.user.first_name).toBe('');
        expect(result.user.last_name).toBe('');
    });
});
