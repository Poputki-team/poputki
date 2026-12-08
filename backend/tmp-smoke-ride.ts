import { prisma } from './src/infrastructure/prisma/prisma.js';
import { createSession } from './src/modules/auth/session.service.js';

const BASE = 'http://127.0.0.1:3001';
const COOKIE = 'poputki_session';

async function main() {
    const perm = await prisma.city.findFirst({ where: { name: { equals: 'Пермь', mode: 'insensitive' } } });
    const yugo = await prisma.city.findFirst({ where: { name: { equals: 'Юго-Камский', mode: 'insensitive' } } });

    console.log('perm:', perm?.id, perm?.name);
    console.log('yugo:', yugo?.id, yugo?.name);

    if (!perm || !yugo) throw new Error('Cities not found');

    const user = await prisma.user.create({
        data: { vkId: `smoke-ride-${Date.now()}`, firstName: 'Тест', lastName: 'Поездка' },
    });
    const { token } = await createSession(user.id);
    const cookie = `${COOKIE}=${token}`;
    const headers = { 'content-type': 'application/json', cookie };

    try {
        const carRes = await fetch(`${BASE}/api/cars`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ make: 'Lada', model: 'Vesta', color: 'белый', year: 2020 }),
        });
        const carBody = await carRes.json();
        console.log('POST /api/cars:', carRes.status, JSON.stringify(carBody));
        const carId = (carBody as { car?: { id: string } }).car?.id;
        if (!carId) throw new Error('Car not created');

        const departureAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const rideRes = await fetch(`${BASE}/api/rides`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                fromCityId: perm.id,
                toCityId: yugo.id,
                carId,
                departureAt,
                price: '300.00',
                seatsTotal: 3,
                description: 'smoke test',
                amenities: ['кондиционер'],
            }),
        });
        const rideBody = await rideRes.json();
        console.log('POST /api/rides:', rideRes.status, JSON.stringify(rideBody));
        const rideId = (rideBody as { ride?: { id: string } }).ride?.id;
        if (!rideId) throw new Error('Ride not created');

        const meRes = await fetch(`${BASE}/api/rides/me`, { headers: { cookie } });
        const meBody = (await meRes.json()) as { rides?: Array<{ id: string }> };
        console.log('GET /api/rides/me:', meRes.status, 'count =', meBody.rides?.length);

        const inDb = await prisma.ride.findUnique({ where: { id: rideId } });
        console.log('ride in DB:', inDb ? `id=${inDb.id} status=${inDb.status} price=${inDb.price.toFixed(2)}` : 'NOT FOUND');
    } finally {
        await prisma.ride.deleteMany({ where: { driverId: user.id } });
        await prisma.car.deleteMany({ where: { ownerId: user.id } });
        await prisma.session.deleteMany({ where: { userId: user.id } });
        await prisma.user.delete({ where: { id: user.id } });
        await prisma.$disconnect();
    }
}

main().catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
});
