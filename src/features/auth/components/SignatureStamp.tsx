import { SHARED_SIGNATURE_MARK_URL, toSignatureDisplayName } from '../data/mockUsers';

interface SignatureStampProps {
  fullName: string;
  className?: string | undefined;
  markClassName?: string | undefined;
  nameClassName?: string | undefined;
}

/** Shared mark image + personal name as separate text under it. */
export function SignatureStamp({
  fullName,
  className,
  markClassName,
  nameClassName,
}: SignatureStampProps) {
  const displayName = toSignatureDisplayName(fullName);

  return (
    <div className={className ?? 'flex flex-col items-center'}>
      <img
        src={SHARED_SIGNATURE_MARK_URL}
        alt=""
        className={markClassName ?? 'block object-contain'}
      />
      <span className={nameClassName ?? 'mt-0.5 text-[11px] font-semibold text-slate-600'}>
        {displayName}
      </span>
    </div>
  );
}
