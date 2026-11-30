import type { ReactNode } from "react";
import { TONE_CLASS, type Tone } from "../../lib/format";

const Pill = ({ tone, children, icon }: { readonly tone: Tone; readonly children: ReactNode; readonly icon?: string }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[0.72rem] font-bold ${TONE_CLASS[tone]}`}
  >
    {icon && <i className={icon} aria-hidden="true"></i>}
    {children}
  </span>
);

export default Pill;
