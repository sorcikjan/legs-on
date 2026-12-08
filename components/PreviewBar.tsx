import { LockIcon } from "@/components/icons";
import { FREE_PREVIEW_MIN } from "@/lib/site";

/** Co je zdarma a co ne: ukázka (prvních FREE_PREVIEW_MIN minut) vs. zamčený zbytek. Na tmavém pozadí. */
export function PreviewBar({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <div aria-hidden="true" className="flex h-2.5 gap-1">
        <span className="w-[38%] bg-accent" />
        <span className="flex-1 bg-[repeating-linear-gradient(135deg,var(--dark-line)_0_6px,transparent_6px_12px)] outline outline-1 -outline-offset-1 outline-dark-line" />
      </div>
      <div className="mt-2.5 flex justify-between gap-4 text-sm">
        <span className="text-on-dark-muted">Prvních {FREE_PREVIEW_MIN} minut zdarma</span>
        <span className="flex items-center gap-1.5 font-medium text-accent">
          <LockIcon size={13} /> Celý díl s předplatným
        </span>
      </div>
    </div>
  );
}
