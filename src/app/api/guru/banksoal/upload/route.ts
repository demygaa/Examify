import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getGuruProfile } from "@/src/lib/session";

const MIME_EXTENSION: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const formData = await request.formData();
        const file = formData.get("file");

        if (
            !file ||
            typeof file === "string" ||
            typeof (file as Blob).arrayBuffer !== "function"
        ) {
            return NextResponse.json(
                { success: false, message: "File gambar wajib diunggah" },
                { status: 400 }
            );
        }

        const uploaded = file as File;
        const extension = MIME_EXTENSION[uploaded.type];

        if (!extension) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Format gambar harus PNG, JPG, atau WebP",
                },
                { status: 400 }
            );
        }

        if (uploaded.size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { success: false, message: "Ukuran gambar maksimal 5MB" },
                { status: 400 }
            );
        }

        const bytes = Buffer.from(await uploaded.arrayBuffer());
        const isPng =
            extension === "png" &&
            bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        const isJpeg =
            extension === "jpg" &&
            bytes[0] === 0xff &&
            bytes[1] === 0xd8 &&
            bytes[2] === 0xff;
        const isWebp =
            extension === "webp" &&
            bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
            bytes.subarray(8, 12).toString("ascii") === "WEBP";

        if (!isPng && !isJpeg && !isWebp) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Isi file tidak sesuai dengan format gambar yang dinyatakan",
                },
                { status: 400 }
            );
        }

        const directory = path.join(process.cwd(), "public", "uploads", "soal");
        const filename = `${randomUUID()}.${extension}`;

        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, filename), bytes);

        return NextResponse.json({
            success: true,
            data: { url: `/uploads/soal/${filename}` },
        });
    } catch (error) {
        console.error("POST /api/guru/banksoal/upload error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal mengunggah gambar" },
            { status: 500 }
        );
    }
}
