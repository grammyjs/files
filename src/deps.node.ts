import * as fs from "fs";
import * as http from "http";
import type { IncomingMessage } from "http";
import * as https from "https";
import * as os from "os";
import * as path from "path";

export { Api, Context, type RawApi, type Transformer } from "grammy";
export { type File } from "grammy/types";

// Determine whether a file path is absolute
export { isAbsolute as isAbsolutePath } from "path";
// Create a temporary file
export const createTempFile = async () =>
    path.join(
        await fs.promises.mkdtemp(
            (await fs.promises.realpath(os.tmpdir())) + path.sep,
        ),
        "filedata",
    );
// Copy a local file to a file path
export const copyFile = fs.promises.copyFile;

// Performs a GET request, following redirects like fetch does, and
// rejects when the server answers with an error status
function requestFile(url: string, redirects = 5): Promise<IncomingMessage> {
    return new Promise((resolve, reject) => {
        const protocol = new URL(url).protocol;
        const client = protocol === "http:"
            ? http
            : protocol === "https:"
            ? https
            : undefined;
        if (client === undefined) {
            reject(
                new Error(`Download failed, unsupported protocol ${protocol}`),
            );
            return;
        }
        client.get(url, (res) => {
            const status = res.statusCode ?? 0;
            const location = res.headers.location;
            if (
                location !== undefined && redirects > 0 &&
                [301, 302, 303, 307, 308].includes(status)
            ) {
                res.resume();
                resolve(
                    requestFile(new URL(location, url).href, redirects - 1),
                );
            } else if (status < 200 || status >= 300) {
                res.resume();
                reject(
                    new Error(
                        `Download failed with status ${status} ${
                            res.statusMessage ?? ""
                        }`.trim(),
                    ),
                );
            } else {
                resolve(res);
            }
        }).on("error", reject);
    });
}

// Streams the response body of a URL
export async function* fetchFile(url: string) {
    const response = await requestFile(url);
    for await (const chunk of response) {
        yield new Uint8Array(chunk);
    }
}
export function readFile(path: string): AsyncIterable<Uint8Array> {
    return fs.createReadStream(path);
}
// Copy a file from a URL to a file path
export async function downloadFile(url: string, dest: string) {
    const res = await requestFile(url);
    const file = fs.createWriteStream(dest);
    try {
        await new Promise<void>((resolve, reject) => {
            res.on("error", reject);
            file.on("error", reject);
            file.on("finish", resolve);
            res.pipe(file);
        });
    } catch (err) {
        file.destroy();
        await fs.promises.unlink(dest).catch(() => undefined);
        throw err;
    }
}
