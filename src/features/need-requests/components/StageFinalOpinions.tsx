import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { ExpandableText } from '@/shared/components/ExpandableText';
import type { NeedRequestDossier, StageSubmission } from '../schemas/needRequestSchemas';
import { getStageMeta, toFaDigits } from '../utils/needRequestFormatters';
import { getSubmissionFinalOpinion } from '../utils/stageSubmissionDisplay';

const NEWEST_TINT = 8;

interface OpinionEntry {
  id: string;
  opinion: string;
  stageNum: number;
  stageTitle: string;
  actorName: string;
  signedAt: string;
}

interface StageFinalOpinionsProps {
  submissions: NeedRequestDossier['submissions'];
  isFa: boolean;
}

function collectOpinions(submissions: StageSubmission[]): OpinionEntry[] {
  const entries: OpinionEntry[] = [];

  for (const sub of submissions) {
    const opinion = getSubmissionFinalOpinion(sub);
    if (!opinion) continue;
    const stage = getStageMeta(sub.stage);
    entries.push({
      id: sub.id,
      opinion,
      stageNum: stage.num,
      stageTitle: stage.short,
      actorName: sub.actor.fullName,
      signedAt: sub.signedAt,
    });
  }

  entries.reverse();
  return entries;
}

function opinionStyle(index: number, total: number): CSSProperties {
  const fade = total <= 1 ? 0 : index / (total - 1);
  const tint = Math.round(NEWEST_TINT * (1 - fade) ** 1.35);
  const emphasis = tint / NEWEST_TINT;

  return {
    '--opinion-tint': `${tint}%`,
    '--opinion-border': `${Math.round(4 + emphasis * 8)}%`,
    '--opinion-bar': `${Math.round(8 + emphasis * 22)}%`,
  } as CSSProperties;
}

export function StageFinalOpinions({ submissions, isFa }: StageFinalOpinionsProps) {
  const { t } = useTranslation('common');
  const opinions = collectOpinions(submissions);

  if (opinions.length === 0) {
    return <span className="text-[12.5px] text-text-muted">{t('desk.sodOpinionsEmpty')}</span>;
  }

  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {opinions.map((entry, index) => {
        const isNewest = index === 0;
        const stageNum = isFa ? toFaDigits(entry.stageNum) : String(entry.stageNum);

        return (
          <li
            key={entry.id}
            className="stage-opinion-card rounded-[14px] border px-3 py-2.5 ps-4"
            style={opinionStyle(index, opinions.length)}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-[8px] border border-border-subtle bg-bg-surface text-[11px] font-bold tabular-nums text-text-primary">
                {stageNum}
              </span>
              <span
                className={`min-w-0 text-[12.5px] leading-5 text-text-primary ${
                  isNewest ? 'font-bold' : 'font-semibold'
                }`}
              >
                {entry.stageTitle}
              </span>
            </div>
            <p className="mt-1.5 mb-0 text-[12px] leading-5 text-text-primary">
              {entry.actorName}
              <span aria-hidden className="px-1 text-text-secondary">
                ·
              </span>
              <span className="tabular-nums">{entry.signedAt}</span>
            </p>
            <ExpandableText
              text={entry.opinion}
              lines={3}
              className="mt-1.5 text-[12.5px] leading-[1.75] font-normal text-text-primary"
            />
          </li>
        );
      })}
    </ol>
  );
}
