import type { WalletContextState } from "@solana/wallet-adapter-react";
import type { Connection, Signer, Transaction } from "@solana/web3.js";

export type SendProgress = { current: number; total: number };

/**
 * 依次发送并确认多笔交易，返回签名列表。
 * 任意一笔失败即抛出；已成功的签名通过 onSent 逐笔回调，便于页面提示部分完成。
 */
export const sendAll = async (
  wallet: Pick<WalletContextState, "sendTransaction" | "publicKey">,
  connection: Connection,
  txs: Transaction[],
  options: {
    signers?: Signer[];
    onProgress?: (progress: SendProgress) => void;
    onSent?: (signature: string, index: number) => void;
  } = {},
): Promise<string[]> => {
  if (!wallet.publicKey) throw new Error("Wallet not connected");
  const signatures: string[] = [];
  for (const [index, tx] of txs.entries()) {
    options.onProgress?.({ current: index + 1, total: txs.length });
    const latest = await connection.getLatestBlockhash("confirmed");
    tx.feePayer = wallet.publicKey;
    tx.recentBlockhash = latest.blockhash;
    const signature = await wallet.sendTransaction(tx, connection, { signers: options.signers });
    const { value } = await connection.confirmTransaction({ signature, ...latest }, "confirmed");
    if (value.err) throw new Error(`Transaction failed: ${JSON.stringify(value.err)}`);
    signatures.push(signature);
    options.onSent?.(signature, index);
  }
  return signatures;
};
