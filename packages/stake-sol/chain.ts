import {
  Authorized,
  Keypair,
  Lockup,
  StakeProgram,
  type Connection,
  type PublicKey,
  Transaction,
} from "@solana/web3.js";

export const stakeRent = (connection: Connection) =>
  connection.getMinimumBalanceForRentExemption(StakeProgram.space);

/** 确认投票账户存在。RPC 能解析时再核对它确实是 Vote 账户。 */
export const assertVoteAccount = async (connection: Connection, vote: PublicKey) => {
  const info = await connection.getParsedAccountInfo(vote, "confirmed");
  if (!info.value) throw new Error("Vote account not found");
  const data = info.value.data;
  if (data && typeof data === "object" && "program" in data && data.program !== "vote") {
    throw new Error("Not a vote account");
  }
};

/** 新建质押账户并把 lamports（含租金）委托给验证者投票账户 */
export const buildStakeTx = (
  wallet: PublicKey,
  stakeAccount: Keypair,
  vote: PublicKey,
  lamports: number,
) =>
  new Transaction().add(
    StakeProgram.createAccount({
      fromPubkey: wallet,
      stakePubkey: stakeAccount.publicKey,
      authorized: new Authorized(wallet, wallet),
      lockup: new Lockup(0, 0, wallet),
      lamports,
    }),
    StakeProgram.delegate({
      stakePubkey: stakeAccount.publicKey,
      authorizedPubkey: wallet,
      votePubkey: vote,
    }),
  );
