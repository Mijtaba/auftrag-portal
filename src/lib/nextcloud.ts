import "server-only";

import path from "node:path";
import {
  createClient,
  type FileStat,
  type ResponseDataDetailed,
  type WebDAVClientError,
} from "webdav";
import { getNextcloudSettings } from "@/lib/integration-settings";

type NextcloudConfig = {
  baseUrl: string;
  username: string;
  password: string;
  rootFolder: string;
  webdavUrl: string;
};

export type OrderFile = {
  name: string;
  path: string;
  mimeType: string | null;
  size: number;
  lastModified: Date;
  etag: string | null;
};

export type UploadedOrderFile = OrderFile & {
  orderFolder: string;
};

const ORDER_SUBFOLDERS = [
  "01_Vertrag",
  "02_Kundendaten",
  "03_Uploads",
  "04_Design",
  "05_Freigabe",
  "06_Druckdaten",
  "07_Rechnung",
  "08_Versand",
] as const;

export class NextcloudError extends Error {
  constructor(
    message: string,
    public readonly operation: string,
    public readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "NextcloudError";
  }
}

async function getConfig(): Promise<NextcloudConfig> {
  const settings = await getNextcloudSettings();
  const baseUrl = settings.baseUrl?.trim().replace(/\/+$/, "");
  const username = settings.username?.trim();
  const password = settings.password;
  const configuredRoot = settings.rootFolder?.trim();

  const missing = [
    !baseUrl && "NEXTCLOUD_BASE_URL",
    !username && "NEXTCLOUD_USERNAME",
    !password && "NEXTCLOUD_PASSWORD",
    !configuredRoot && "NEXTCLOUD_ROOT_FOLDER",
  ].filter(Boolean);

  if (missing.length) {
    throw new NextcloudError(
      `Missing Nextcloud configuration: ${missing.join(", ")}`,
      "configure",
    );
  }

  const rootFolder = normalizeAbsolutePath(configuredRoot!);

  return {
    baseUrl: baseUrl!,
    username: username!,
    password: password!,
    rootFolder,
    webdavUrl: `${baseUrl}/remote.php/dav/files/${encodeURIComponent(username!)}`,
  };
}

async function getClient() {
  const config = await getConfig();
  return {
    config,
    client: createClient(config.webdavUrl, {
      username: config.username,
      password: config.password,
    }),
  };
}

function normalizeAbsolutePath(value: string) {
  const normalized = path.posix.normalize(`/${value.replaceAll("\\", "/")}`);
  if (normalized === "/.." || normalized.startsWith("/../")) {
    throw new NextcloudError("Invalid Nextcloud path.", "validate-path");
  }
  return normalized.replace(/\/+$/, "") || "/";
}

function safeSegment(value: string, field: string) {
  const sanitized = value
    .normalize("NFKC")
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^\.+|\.+$/g, "")
    .trim();

  if (!sanitized || sanitized === "." || sanitized === "..") {
    throw new NextcloudError(`Invalid ${field}.`, "validate-path");
  }

  return sanitized.slice(0, 120);
}

function errorStatus(error: unknown) {
  if (typeof error !== "object" || error === null) return undefined;
  return typeof (error as WebDAVClientError).status === "number"
    ? (error as WebDAVClientError).status
    : undefined;
}

function wrapError(operation: string, error: unknown): never {
  if (error instanceof NextcloudError) throw error;

  const status = errorStatus(error);
  const detail =
    error instanceof Error && error.message
      ? error.message
      : "Unknown Nextcloud error";

  throw new NextcloudError(
    `Nextcloud ${operation} failed${status ? ` (${status})` : ""}: ${detail}`,
    operation,
    status,
    { cause: error },
  );
}

async function ensureRootFolder() {
  const { client, config } = await getClient();
  try {
    await client.createDirectory(config.rootFolder, { recursive: true });
    return { client, config };
  } catch (error) {
    wrapError("create-root-folder", error);
  }
}

async function resolveOrderFolder(orderNumber: string) {
  const safeOrderNumber = safeSegment(orderNumber, "order number");
  const folderName = `Auftrag-${safeOrderNumber}`;
  const { client, config } = await ensureRootFolder();

  try {
    const entries = await client.getDirectoryContents(config.rootFolder, {
      deep: true,
    });
    const match = entries.find(
      (entry) => entry.type === "directory" && entry.basename === folderName,
    );

    return {
      client,
      config,
      orderFolder:
        match?.filename ?? path.posix.join(config.rootFolder, "Kunden", folderName),
      exists: Boolean(match),
    };
  } catch (error) {
    wrapError("resolve-order-folder", error);
  }
}

function mapFile(file: FileStat): OrderFile {
  return {
    name: file.basename,
    path: file.filename,
    mimeType: file.mime ?? null,
    size: file.size,
    lastModified: new Date(file.lastmod),
    etag: file.etag,
  };
}

function unwrapStat(result: FileStat | ResponseDataDetailed<FileStat>) {
  return "data" in result ? result.data : result;
}

export async function createOrderFolder(orderNumber: string, customerName: string) {
  const safeOrderNumber = safeSegment(orderNumber, "order number");
  const safeCustomerName = safeSegment(customerName, "customer name");
  const { client, config } = await ensureRootFolder();
  const orderFolder = path.posix.join(
    config.rootFolder,
    "Kunden",
    safeCustomerName,
    `Auftrag-${safeOrderNumber}`,
  );

  try {
    await client.createDirectory(orderFolder, { recursive: true });
    await Promise.all(
      ORDER_SUBFOLDERS.map(async (folder) => {
        const folderPath = path.posix.join(orderFolder, folder);
        if (!(await client.exists(folderPath))) {
          await client.createDirectory(folderPath);
        }
      }),
    );
    return orderFolder;
  } catch (error) {
    wrapError("create-order-folder", error);
  }
}

export async function uploadFileToOrder(
  orderNumber: string,
  file: File,
  targetFolder: (typeof ORDER_SUBFOLDERS)[number] = "03_Uploads",
  remoteFileName?: string,
  customerName?: string,
) {
  if (!(file instanceof File) || file.size === 0) {
    throw new NextcloudError("A non-empty file is required.", "upload-file");
  }

  let resolved = await resolveOrderFolder(orderNumber);
  if (!resolved.exists && customerName) {
    await createOrderFolder(orderNumber, customerName);
    resolved = await resolveOrderFolder(orderNumber);
  }
  const safeFileName = safeSegment(remoteFileName ?? file.name, "file name");
  const orderFolder = resolved.orderFolder;
  const uploadFolder = path.posix.join(orderFolder, targetFolder);
  const filePath = path.posix.join(uploadFolder, safeFileName);

  try {
    if (!resolved.exists) {
      throw new NextcloudError(
        "The order folder does not exist. Create it before uploading files.",
        "upload-file",
      );
    }
    await resolved.client.createDirectory(uploadFolder, { recursive: true });

    const uploaded = await resolved.client.putFileContents(
      filePath,
      Buffer.from(await file.arrayBuffer()),
      { overwrite: true, contentLength: file.size },
    );

    if (!uploaded) {
      throw new NextcloudError(
        `The file "${safeFileName}" was not uploaded.`,
        "upload-file",
      );
    }

    const stat = unwrapStat(await resolved.client.stat(filePath));
    return { ...mapFile(stat), orderFolder } satisfies UploadedOrderFile;
  } catch (error) {
    wrapError("upload-file", error);
  }
}

export async function listOrderFiles(orderNumber: string) {
  const resolved = await resolveOrderFolder(orderNumber);
  if (!resolved.exists) return [];

  try {
    const entries = await resolved.client.getDirectoryContents(resolved.orderFolder, {
      deep: true,
    });
    return entries.filter((entry) => entry.type === "file").map(mapFile);
  } catch (error) {
    wrapError("list-order-files", error);
  }
}

export async function createShareLink(filePath: string) {
  const config = await getConfig();
  const normalizedPath = normalizeAbsolutePath(filePath);

  if (
    normalizedPath !== config.rootFolder &&
    !normalizedPath.startsWith(`${config.rootFolder}/`)
  ) {
    throw new NextcloudError(
      "Sharing is restricted to the configured root folder.",
      "create-share-link",
    );
  }

  try {
    const response = await fetch(
      `${config.baseUrl}/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(
            `${config.username}:${config.password}`,
          ).toString("base64")}`,
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
          "OCS-APIRequest": "true",
        },
        body: new URLSearchParams({
          path: normalizedPath,
          shareType: "3",
          permissions: "1",
        }),
        cache: "no-store",
      },
    );

    const payload = (await response.json().catch(() => null)) as
      | {
          ocs?: {
            meta?: { statuscode?: number; message?: string };
            data?: { url?: string };
          };
        }
      | null;
    const statusCode = payload?.ocs?.meta?.statuscode;
    const shareUrl = payload?.ocs?.data?.url;

    if (!response.ok || statusCode !== 100 || !shareUrl) {
      throw new NextcloudError(
        payload?.ocs?.meta?.message || "Nextcloud did not return a share URL.",
        "create-share-link",
        response.status,
      );
    }

    return shareUrl;
  } catch (error) {
    wrapError("create-share-link", error);
  }
}

export async function deleteFile(filePath: string) {
  const { client, config } = await getClient();
  const normalizedPath = normalizeAbsolutePath(filePath);

  if (
    normalizedPath === config.rootFolder ||
    !normalizedPath.startsWith(`${config.rootFolder}/`)
  ) {
    throw new NextcloudError(
      "Deletion is restricted to files inside the configured root folder.",
      "delete-file",
    );
  }

  try {
    const stat = unwrapStat(await client.stat(normalizedPath));
    if (stat.type !== "file") {
      throw new NextcloudError("The requested path is not a file.", "delete-file");
    }
    await client.deleteFile(normalizedPath);
  } catch (error) {
    wrapError("delete-file", error);
  }
}

export async function downloadFile(filePath: string) {
  const { client, config } = await getClient();
  const normalizedPath = normalizeAbsolutePath(filePath);

  if (
    normalizedPath === config.rootFolder ||
    !normalizedPath.startsWith(`${config.rootFolder}/`)
  ) {
    throw new NextcloudError(
      "Downloading is restricted to files inside the configured root folder.",
      "download-file",
    );
  }

  try {
    const stat = unwrapStat(await client.stat(normalizedPath));
    if (stat.type !== "file") {
      throw new NextcloudError(
        "The requested path is not a file.",
        "download-file",
      );
    }
    const contents = await client.getFileContents(normalizedPath, {
      format: "binary",
    });
    const rawContents =
      typeof contents === "object" && contents !== null && "data" in contents
        ? contents.data
        : contents;
    const buffer =
      typeof rawContents === "string"
        ? Buffer.from(rawContents)
        : rawContents instanceof ArrayBuffer
          ? Buffer.from(new Uint8Array(rawContents))
          : Buffer.from(rawContents as Uint8Array);
    return {
      contents: buffer,
      file: mapFile(stat),
    };
  } catch (error) {
    wrapError("download-file", error);
  }
}

export async function testNextcloudConnection() {
  const { client, config } = await ensureRootFolder();
  try {
    await client.getDirectoryContents(config.rootFolder);
    return true;
  } catch (error) {
    wrapError("test-connection", error);
  }
}

// Compatibility adapter for the existing order action.
export async function uploadPdfToNextcloud(file: File, orderNumber: string) {
  const uploaded = await uploadFileToOrder(orderNumber, file);
  const shareLink = await createShareLink(uploaded.path);
  return {
    storagePath: uploaded.path,
    url: shareLink,
  };
}
