export {
    Api,
    Context,
    type RawApi,
    type Transformer,
} from "https://lib.deno.dev/x/grammy@v1/mod.ts";
export type { File } from "https://lib.deno.dev/x/grammy@v1/types.ts";

// Determine whether a file path is absolute
export { isAbsolute as isAbsolutePath } from "https://deno.land/std@0.135.0/path/mod.ts";
// Perform a request and returns the raw body
export async function fetchFile(url: string) {
    const response = await fetch(url);
    if (!response.ok) {
        await response.body?.cancel();
        throw new Error(
            `Download failed with status ${response.status} ${response.statusText}`,
        );
    }
    if (response.body === null) {
        throw new Error("Download failed, no response body!");
    }
    return response.body;
}
// Create a temporary file, and copy a local file to a file path
export const { makeTempFile: createTempFile, copyFile } = Deno;
export async function* readFile(path: string): AsyncIterable<Uint8Array> {
    const file = await Deno.open(path);
    yield* file.readable;
}
// Copy a file from a URL to a file path
export async function downloadFile(url: string, dest: string) {
    const body = await fetchFile(url);
    using writer = await Deno.open(dest, {
        create: true,
        write: true,
        truncate: true,
    });
    await body.pipeTo(writer.writable);
}
