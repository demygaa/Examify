import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/src/generated/prisma/client";

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "root",
  password: "",
  database: "examify",
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSchemaVersion: string | undefined;
};

const skemaVersi = "20261128000109_add_aktivitas_siswa";
const modelBaru = [
  "jawabanSiswa",
  "jawabanOpsi",
  "jawabanPernyataan",
  "logPelanggaran",
  "pengumuman",
  "aktivitasSiswa",
];

const prismaValid = (client?: PrismaClient, versi?: string) =>
  Boolean(
    client &&
      versi === skemaVersi &&
      modelBaru.every((model) => model in client)
  );

export const prisma = prismaValid(
  globalForPrisma.prisma,
  globalForPrisma.prismaSchemaVersion
)
  ? (globalForPrisma.prisma as PrismaClient)
  : new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchemaVersion = skemaVersi;
}