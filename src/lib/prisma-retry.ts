const jedaRetry = [25, 75, 150];

function adalahKonflikTulis(error: unknown) {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "P2034"
    );
}

export async function denganRetryP2034<T>(
    operasi: () => Promise<T>,
    percobaanMaksimal = 3
): Promise<T> {
    let percobaan = 0;

    while (true) {
        try {
            return await operasi();
        } catch (error) {
            percobaan += 1;

            if (!adalahKonflikTulis(error) || percobaan >= percobaanMaksimal) {
                throw error;
            }

            await new Promise((resolve) =>
                setTimeout(resolve, jedaRetry[percobaan - 1] ?? 150)
            );
        }
    }
}
