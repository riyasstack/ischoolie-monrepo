import { type FileStorage, type StoredFile } from "../social/storage";
/** Keys of files that are encrypted: private documents. */
export declare const isPrivateKey: (key: string) => boolean;
/** The 32-byte key from FILE_ENCRYPTION_KEY (base64 or base64url). */
export declare function parseFileKey(text: string): Buffer;
export declare function encryptFile(key: Buffer, name: string, plain: Buffer): Buffer;
export declare const isEncrypted: (data: Buffer) => boolean;
/** The plain file. Throws if it was changed, or stored under another name, or the key is wrong. */
export declare function decryptFile(key: Buffer, name: string, data: Buffer): Buffer;
export declare class EncryptedFileStorage implements FileStorage {
    private readonly inner;
    private readonly key;
    constructor(inner: FileStorage, key: Buffer);
    put(key: string, data: Buffer): Promise<void>;
    get(key: string): Promise<StoredFile | null>;
    delete(key: string): Promise<void>;
    deletePrefix(prefix: string): Promise<void>;
}
