import { useWallet } from "@solana/wallet-adapter-react";
import { useT } from "../../../../src/i18n";
import { useConnectWallet } from "../../../../src/ui/connect-wallet";
import { messages } from "../../i18n/messages";

const shortAddress = (addr: string) => `${addr.slice(0, 4)}…${addr.slice(-4)}`;

export const WalletButton = () => {
  const { disconnect, connected, publicKey, connecting } = useWallet();
  const onConnect = useConnectWallet();
  const t = useT(messages);

  if (connected && publicKey) {
    return (
      <button
        type="button"
        className="pg__wallet pg__wallet--on"
        onClick={() => void disconnect()}
        title={t("disconnect")}
      >
        <span className="pg__dot" aria-hidden="true" />
        {shortAddress(publicKey.toBase58())}
      </button>
    );
  }

  return (
    <button type="button" className="pg__wallet" onClick={onConnect} disabled={connecting}>
      {connecting ? t("connecting") : t("connect")}
    </button>
  );
};
