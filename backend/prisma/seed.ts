import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const FROM_CITY_NAME = 'Пермь';
const TO_CITY_NAME = 'Юго-Камский';

type SeedUser = {
    id: string;
    vkId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string;
    phone: string;
    bank: string;
    vkUrl: string;
    car: {
        id: string;
        make: string;
        model: string;
        color: string;
        year: number;
    };
    ride: {
        id: string;
        direction: 'to' | 'from';
        daysFromNow: number;
        hour: number;
        minute: number;
        price: string;
        seatsTotal: number;
        seatsAvailable: number;
        description: string;
        amenities: string[];
        fromPoint: string;
        toPoint: string;
    };
};

const seedUsers: SeedUser[] = [
    {
        id: 'seed-user-alexey',
        vkId: 'seed-vk-10001',
        firstName: 'Алексей',
        lastName: 'Иванов',
        avatarUrl: 'https://i.pravatar.cc/200?img=12',
        phone: '+7 912 345-67-89',
        bank: 'Сбербанк',
        vkUrl: 'https://vk.com/id10001',
        car: {
            id: 'seed-car-alexey',
            make: 'Lada',
            model: 'Vesta',
            color: 'Белый',
            year: 2021,
        },
        ride: {
            id: 'seed-ride-alexey',
            direction: 'to',
            daysFromNow: 1,
            hour: 8,
            minute: 30,
            price: '350',
            seatsTotal: 3,
            seatsAvailable: 3,
            description: 'Выезжаю с Автовокзала, могу забрать по пути. Багаж небольшой.',
            amenities: ['Кондиционер', 'Багаж'],
            fromPoint: 'Автовокзал',
            toPoint: 'Центр, ул. Ленина',
        },
    },
    {
        id: 'seed-user-maria',
        vkId: 'seed-vk-10002',
        firstName: 'Мария',
        lastName: 'Петрова',
        avatarUrl: 'https://i.pravatar.cc/200?img=47',
        phone: '+7 902 111-22-33',
        bank: 'Т-Банк',
        vkUrl: 'https://vk.com/id10002',
        car: {
            id: 'seed-car-maria',
            make: 'Kia',
            model: 'Rio',
            color: 'Красный',
            year: 2019,
        },
        ride: {
            id: 'seed-ride-maria',
            direction: 'from',
            daysFromNow: 2,
            hour: 18,
            minute: 0,
            price: '300',
            seatsTotal: 2,
            seatsAvailable: 2,
            description: 'Обратно в Пермь вечером. Детское кресло есть, не курю.',
            amenities: ['Детское кресло', 'Кондиционер'],
            fromPoint: 'Площадь перед администрацией',
            toPoint: 'ТЦ «Планета»',
        },
    },
    {
        id: 'seed-user-dmitry',
        vkId: 'seed-vk-10003',
        firstName: 'Дмитрий',
        lastName: 'Соколов',
        avatarUrl: 'https://i.pravatar.cc/200?img=33',
        phone: '+7 950 777-88-99',
        bank: 'Альфа-Банк',
        vkUrl: 'https://vk.com/id10003',
        car: {
            id: 'seed-car-dmitry',
            make: 'Renault',
            model: 'Logan',
            color: 'Серый',
            year: 2017,
        },
        ride: {
            id: 'seed-ride-dmitry',
            direction: 'to',
            daysFromNow: 3,
            hour: 7,
            minute: 15,
            price: '400',
            seatsTotal: 4,
            seatsAvailable: 4,
            description: 'Ранний выезд, чтобы не стоять в пробках. Остановка у Комсомольского проспекта.',
            amenities: ['Багаж'],
            fromPoint: 'Комсомольский проспект, 1',
            toPoint: 'Юго-Камский, почта',
        },
    },
];

function rideDepartureAt(daysFromNow: number, hour: number, minute: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    date.setHours(hour, minute, 0, 0);
    return date;
}

async function main() {
    const [fromCity, toCity] = await Promise.all([
        prisma.city.findFirst({ where: { name: FROM_CITY_NAME, region: 'Пермский край' } }),
        prisma.city.findFirst({ where: { name: TO_CITY_NAME, region: 'Пермский край' } }),
    ]);

    if (!fromCity || !toCity) {
        throw new Error(`Не найдены города «${FROM_CITY_NAME}» и «${TO_CITY_NAME}»`);
    }

    for (const seed of seedUsers) {
        await prisma.user.upsert({
            where: { id: seed.id },
            create: {
                id: seed.id,
                vkId: seed.vkId,
                firstName: seed.firstName,
                lastName: seed.lastName,
                avatarUrl: seed.avatarUrl,
                phone: seed.phone,
                bank: seed.bank,
                vkUrl: seed.vkUrl,
            },
            update: {
                firstName: seed.firstName,
                lastName: seed.lastName,
                avatarUrl: seed.avatarUrl,
                phone: seed.phone,
                bank: seed.bank,
                vkUrl: seed.vkUrl,
            },
        });

        await prisma.car.upsert({
            where: { id: seed.car.id },
            create: {
                id: seed.car.id,
                ownerId: seed.id,
                make: seed.car.make,
                model: seed.car.model,
                color: seed.car.color,
                year: seed.car.year,
            },
            update: {
                ownerId: seed.id,
                make: seed.car.make,
                model: seed.car.model,
                color: seed.car.color,
                year: seed.car.year,
            },
        });

        const departureAt = rideDepartureAt(seed.ride.daysFromNow, seed.ride.hour, seed.ride.minute);
        const fromCityId = seed.ride.direction === 'to' ? fromCity.id : toCity.id;
        const toCityId = seed.ride.direction === 'to' ? toCity.id : fromCity.id;

        await prisma.ride.upsert({
            where: { id: seed.ride.id },
            create: {
                id: seed.ride.id,
                driverId: seed.id,
                fromCityId,
                toCityId,
                carId: seed.car.id,
                departureAt,
                price: seed.ride.price,
                seatsTotal: seed.ride.seatsTotal,
                seatsAvailable: seed.ride.seatsAvailable,
                status: 'PUBLISHED',
                description: seed.ride.description,
                amenities: seed.ride.amenities,
                fromPoint: seed.ride.fromPoint,
                toPoint: seed.ride.toPoint,
            },
            update: {
                driverId: seed.id,
                fromCityId,
                toCityId,
                carId: seed.car.id,
                departureAt,
                price: seed.ride.price,
                seatsTotal: seed.ride.seatsTotal,
                seatsAvailable: seed.ride.seatsAvailable,
                status: 'PUBLISHED',
                description: seed.ride.description,
                amenities: seed.ride.amenities,
                fromPoint: seed.ride.fromPoint,
                toPoint: seed.ride.toPoint,
            },
        });

        console.log(
            `Пользователь ${seed.firstName} ${seed.lastName}: поездка ${seed.ride.direction === 'to' ? 'Пермь → Юго-Камский' : 'Юго-Камский → Пермь'} на ${departureAt.toLocaleString('ru-RU')}`
        );
    }

    console.log('Тестовые пользователи и поездки добавлены');
}

main()
    .catch((error: unknown) => {
        console.error('Не удалось добавить тестовые данные:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
