import type { Connection, PublicKey } from "@solana/web3.js";

export type AccountView = {
  address: string;
  exists: boolean;
  lamports: number;
  owner: string | null;
  executable: boolean;
  dataLength: number;
  parsedType: string | null;
  parsed: string | null;
};

export const lookupAccount = async (connection: Connection, address: PublicKey): Promise<AccountView> => {
  const info = await connection.getParsedAccountInfo(address, "confirmed");
  const value = info.value;
  if (!value) {
    return {
      address: address.toBase58(),
      exists: false,
      lamports: 0,
      owner: null,
      executable: false,
      dataLength: 0,
      parsedType: null,
      parsed: null,
    };
  }
  const data = value.data;
  const parsed =
    data && typeof data === "object" && "parsed" in data
      ? (data.parsed as { type?: string; info?: unknown })
      : null;
  return {
    address: address.toBase58(),
    exists: true,
    lamports: value.lamports,
    owner: value.owner.toBase58(),
    executable: value.executable,
    dataLength: Buffer.isBuffer(data) ? data.length : Array.isArray(data) ? data[1] === "base64" ? 0 : 0 : 0,
    parsedType: parsed?.type ?? null,
    parsed: parsed?.info ? JSON.stringify(parsed.info, null, 2) : null,
  };
};
