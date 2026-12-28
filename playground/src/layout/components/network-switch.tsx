import { useT } from "../../../../src/i18n";
import { NETWORKS } from "../../config/network";
import { messages } from "../../i18n/messages";
import { useNetwork } from "../../provider";

export const NetworkSwitch = () => {
  const { network, setNetwork } = useNetwork();
  const t = useT(messages);

  return (
    <div className="pg__seg" role="group" aria-label={t("network")}>
      {NETWORKS.map((n) => (
        <button
          key={n.id}
          type="button"
          aria-pressed={network === n.id}
          onClick={() => setNetwork(n.id)}
        >
          {n.label}
        </button>
      ))}
    </div>
  );
};
