import React, { useEffect, useState } from 'react';
import { Avatar } from '@mantine/core';
import { ChineseEra, Emperor } from '../../types';
import classes from './ChineseEraCard.module.css';
import { getElementColor } from '@/utils/colorUtils';
import { formatCommonYear, formatYearOfEra } from '@/utils/yearUtils';
import oldPaper from '../../assets/images/grunge-stained-old-paper-texture.webp';

// Makes the stains of the paper lighter behind the text
const PAPER_TINT = 'linear-gradient(rgb(249 240 218 / 55%), rgb(249 240 218 / 55%))';

interface ChineseEraCardProps {
  era: ChineseEra;
  emperor: Emperor;
  /** The year that was searched, which is displayed with the year of the era */
  year?: number;
}

const ChineseEraCard: React.FC<ChineseEraCardProps> = ({ era, emperor, year }) => {
  const yearOfEra = year === undefined ? null : formatYearOfEra(era, year);
  const [backgroundColor, color] = getElementColor(era.element);

  const [avatarSrc, setAvatarSrc] = useState(null);
  useEffect(() => {
    import(`../../assets/avatars/${emperor.id}.webp`)
      .then((module) => setAvatarSrc(module.default))
      .catch(() => setAvatarSrc(null));
  }, [emperor.id]);

  return (
    <article
      className={classes.card}
      style={{ backgroundImage: `${PAPER_TINT}, url(${oldPaper})` }}
    >
      <div className={classes.slip}>
        <h1 className={classes.name} data-long={era.name.length > 3 || undefined}>
          {era.name}
        </h1>
      </div>

      <div>
        {era.start && era.end && (
          <p className={classes.dates}>
            {era.start} - {era.end}
          </p>
        )}
        {year !== undefined && yearOfEra !== null && (
          <p className={classes.year}>
            {yearOfEra} = {formatCommonYear(year)}
          </p>
        )}
        {era.remark && <p className={classes.remark}>{era.remark}</p>}
      </div>

      <div className={classes.emperor}>
        <div className={classes.person}>
          <Avatar className={classes.avatar} src={avatarSrc} alt={emperor.name} size="lg" />
          <span>
            {emperor.title && <span>{emperor.title}</span>} <span>{emperor.name}</span>
          </span>
        </div>
        {emperor.first_regnal_year && emperor.final_regnal_year && (
          <p className={classes.reign}>
            在位時間: {emperor.first_regnal_year} - {emperor.final_regnal_year}
          </p>
        )}
      </div>

      <div
        className={classes.dynasty}
        data-long={emperor.dynasty_name.length > 3 || undefined}
        style={{ backgroundColor, color }}
      >
        {emperor.dynasty_name}
      </div>
    </article>
  );
};

export default ChineseEraCard;
