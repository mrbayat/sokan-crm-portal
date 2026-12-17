import { useTranslation } from 'react-i18next';
import { buildCostEstimateView, formatScaledAmount } from '../utils/needRequestFormatters';

export interface CostEstimateFiguresProps {
  totalRial: number;
  totalUsd: number;
  isFa: boolean;
  className?: string | undefined;
}

export function CostEstimateFigures({
  totalRial,
  totalUsd,
  isFa,
  className,
}: CostEstimateFiguresProps) {
  const { t } = useTranslation('common');
  const view = buildCostEstimateView(totalRial, totalUsd);

  if (view.millionRial === null && view.thousandUsd === null) {
    return <span className={className}>{t('cartable.unspecified')}</span>;
  }

  return (
    <span className={className}>
      {view.millionRial !== null ? (
        <span className="block">
          {formatScaledAmount(view.millionRial, isFa)} {t('cost.millionRial')}
        </span>
      ) : null}
      {view.thousandUsd !== null ? (
        <span className="block">
          {formatScaledAmount(view.thousandUsd, isFa)} {t('cost.thousandUsd')}
        </span>
      ) : null}
      {view.fxRateRialPerUsd !== null ? (
        <span className="block">
          {formatScaledAmount(view.fxRateRialPerUsd, isFa)} {t('cost.fxRate')}
        </span>
      ) : null}
    </span>
  );
}
