import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ExpandableTextProps {
  text: string;
  lines?: number;
  className?: string;
  buttonClassName?: string;
}

export function ExpandableText({
  text,
  lines = 3,
  className = '',
  buttonClassName = '',
}: ExpandableTextProps) {
  const { t } = useTranslation('common');
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;

    const measure = () => {
      if (expanded) return;
      setOverflows(el.scrollHeight > el.clientHeight + 1);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, lines, expanded]);

  const showToggle = overflows || expanded;

  return (
    <div className={`min-w-0 max-w-full ${className}`.trim()}>
      <p
        ref={textRef}
        className="m-0 max-w-full break-words whitespace-pre-wrap [overflow-wrap:anywhere]"
        style={
          expanded
            ? undefined
            : {
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: lines,
                overflow: 'hidden',
              }
        }
      >
        {text}
      </p>
      {showToggle ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className={`mt-1 cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold text-accent underline-offset-2 hover:underline ${buttonClassName}`.trim()}
          aria-expanded={expanded}
        >
          {expanded ? t('ui.showLess') : t('ui.showMore')}
        </button>
      ) : null}
    </div>
  );
}
