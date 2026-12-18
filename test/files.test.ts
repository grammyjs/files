import { downloadFile, fetchFile } from "../src/deps.deno.ts";

function assertEquals(actual: unknown, expected: unknown) {
    if (actual !== expected) {
        throw new Error(`Expected ${expected}, got ${actual}`);
    }
}

async function withServer(
    handler: (req: Request) => Response,
    run: (base: string) => Promise<void>,
) {
    const server = Deno.serve(
        { port: 0, onListen: () => {} },
        handler,
    );
    try {
        await run(`http://127.0.0.1:${server.addr.port}`);
    } finally {
        await server.shutdown();
    }
}

Deno.test("fetchFile rejects on an error status", async () => {
    await withServer(
        () => new Response("not found", { status: 404 }),
        async (base) => {
            let threw = false;
            try {
                await fetchFile(`${base}/file`);
            } catch {
                threw = true;
            }
            assertEquals(threw, true);
        },
    );
});

Deno.test("downloadFile writes the body and overwrites existing files", async () => {
    await withServer(
        () => new Response("hello"),
        async (base) => {
            const dest = await Deno.makeTempFile();
            await Deno.writeTextFile(dest, "old contents that are longer");
            await downloadFile(`${base}/file`, dest);
            assertEquals(await Deno.readTextFile(dest), "hello");
            await Deno.remove(dest);
        },
    );
});
