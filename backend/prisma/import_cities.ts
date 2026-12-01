import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'csv-parse';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const csvPath = resolve(process.cwd(), 'src/aseets/data.csv');
const batchSize = 500;

type CsvRow = {
    id: string;
    region: string;
    municipality: string;
    settlement: string;
    type: string;
    latitude_dd: string;
    longitude_dd: string;
};

type CityRecord = {
    id: string;
    region: string;
    municipality: string | null;
    name: string;
    type: string;
    latitude: number | null;
    longitude: number | null;
};

function parseCoordinate(value: string, fieldName: string): number | null {
    const trimmed = value.trim();

    if (trimmed === '') {
        return null;
    }

    const coordinate = Number(trimmed);

    if (!Number.isFinite(coordinate)) {
        throw new Error(`Invalid ${fieldName}: "${value}"`);
    }

    return coordinate;
}

function toCityRecord(row: CsvRow): CityRecord {
    const id = row.id.trim();
    const region = row.region.trim();
    const name = row.settlement.trim();
    const type = row.type.trim();

    if (!id || !region || !name || !type) {
        throw new Error(`CSV row is missing a required field: ${JSON.stringify(row)}`);
    }

    return {
        id,
        region,
        municipality: row.municipality.trim() || null,
        name,
        type,
        latitude: parseCoordinate(row.latitude_dd, 'latitude_dd'),
        longitude: parseCoordinate(row.longitude_dd, 'longitude_dd'),
    };
}

async function main() {
    let batch: CityRecord[] = [];
    let importedCount = 0;

    const parser = createReadStream(csvPath).pipe(
        parse({
            columns: true,
            skip_empty_lines: true,
            bom: true,
            trim: true,
        })
    );

    for await (const rawRow of parser) {
        const city = toCityRecord(rawRow as CsvRow);
        batch.push(city);

        if (batch.length >= batchSize) {
            await prisma.city.createMany({
                data: batch,
                skipDuplicates: true,
            });

            importedCount += batch.length;
            console.log(`Processed ${importedCount} rows`);
            batch = [];
        }
    }

    if (batch.length > 0) {
        await prisma.city.createMany({
            data: batch,
            skipDuplicates: true,
        });

        importedCount += batch.length;
    }

    console.log(`Finished processing ${importedCount} city rows`);
}

main()
    .catch((error: unknown) => {
        console.error('Failed to import settlements:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });