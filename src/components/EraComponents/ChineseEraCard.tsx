import React, { useEffect, useState } from 'react';
import { ChineseEra, Emperor } from '../../types';
import classes from './ChineseEraCard.module.css';
import { getElementColor } from '@/utils/colorUtils';
import {
  formatCommonYear,
  formatPeriod,
  formatYearOfEra,
  toChineseDigits,
} from '@/utils/yearUtils';

interface ChineseEraCardProps {
  era: ChineseEra;
  emperor: Emperor;
  /** The year that was searched, which is displayed with the year of the era */
  year?: number;
}

/** An era in vertical columns, which are read from right to left */
const ChineseEraCard: React.FC<ChineseEraCardProps> = ({ era, emperor, year }) => {
  const yearOfEra = year === undefined ? null : formatYearOfEra(era, year);
  const [backgroundColor, color] = getElementColor(era.element);

  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  useEffect(() => {
    let isCurrent = true;
    import(`../../assets/avatars/${emperor.id}.webp`)
      .then((module) => isCurrent && setAvatarSrc(module.default))
      // Most emperors have no portrait
      .catch(() => isCurrent && setAvatarSrc(null));
    return () => {
      isCurrent = false;
    };
  }, [emperor.id]);

  return (
    <article className={classes.card} data-long={(era.remark?.length ?? 0) > 150 || undefined}>
      <div className={classes.heading}>
        <h3 className={classes.name} data-length={era.name.length}>
          {era.name}
        </h3>
        {avatarSrc && <img className={classes.avatar} src={avatarSrc} alt={emperor.name} />}
      </div>
      {year !== undefined && yearOfEra !== null && (
        <p className={classes.year}>
          {yearOfEra}，即{toChineseDigits(formatCommonYear(year))}
        </p>
      )}
      <p className={classes.dates}>{formatPeriod(era.start, era.end)}</p>
      <p className={classes.emperor}>
        <span className={classes.dynasty} style={{ backgroundColor, color }}>
          {emperor.dynasty_name}
        </span>
        {emperor.title && <span>{emperor.title}</span>}
        <span>{emperor.name}</span>
      </p>
      {emperor.first_regnal_year && emperor.final_regnal_year && (
        <p className={classes.note}>
          {'在位\u3000'}
          {formatPeriod(emperor.first_regnal_year, emperor.final_regnal_year)}
        </p>
      )}
      {era.remark && <p className={classes.note}>{toChineseDigits(era.remark)}</p>}
    </article>
  );
};

export default ChineseEraCard;
