import { ResponseError } from "@grammyjs/grammy/types";
export type { File } from "@grammyjs/grammy/types";
export type { Api, Context, Transformer } from "@grammyjs/grammy";

// Determine whether a file path is absolute
export { isAbsolute as isAbsolutePath } from "node:path";

const fs = globalThis.process?.getBuiltinModule("node:fs") ?? {};

let id = 0, tempDir: string;
export async function createTempFile() {
    if ("Deno" in globalThis) {
        tempDir ??= await Deno.makeTempDir({ prefix: "grammY" });
    } else {
        tempDir ??= await fs.promises.mkdtemp(
            `${process.getBuiltinModule("node:os").tmpdir()}/grammY`,
        );
    }
    return `${tempDir}/${id++}`;
}
async function fetchFile(url: URL | string, init?: RequestInit) {
    const response = await fetch(url, init);
    if (!response.ok || response.body === null) {
        await response.body?.cancel();
        throw new ResponseError(response);
    }
    return response.body;
}
export async function* readFile(path: string): AsyncIterable<Uint8Array> {
    if ("Deno" in globalThis) {
        const file = await Deno.open(path);
        yield* file.readable;
    } else {
        yield* fs.createReadStream(path);
    }
}
export async function copyFile(src: string, dest: string) {
    if ("Deno" in globalThis) {
        await Deno.copyFile(src, dest);
    } else {
        await fs.promises.copyFile(src, dest);
    }
}
// Copy a file from a URL to a file path
export async function downloadFile(url: URL | string, dest: string) {
    const body = await fetchFile(url);
    if ("Deno" in globalThis) {
        await Deno.writeFile(dest, body);
    } else {
        await fs.promises.writeFile(dest, body);
    }
}
