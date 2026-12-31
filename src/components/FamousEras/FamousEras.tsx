import React from 'react';
import { Link } from 'react-router-dom';
import { ChineseEra, Emperor } from '../../types';
import { toSearchParams } from '../../utils/searchParams';
import { toChineseDigits } from '../../utils/yearUtils';
import classes from './FamousEras.module.css';

/** Well-known eras, as pairs of the name and the emperor id */
export const FAMOUS_ERAS = [
  ['建元', '西漢-劉徹'],
  ['建武', '東漢-劉秀'],
  ['建安', '東漢-劉協'],
  ['太康', '西晉-司馬炎'],
  ['太和', '北魏-元宏'],
  ['開皇', '隋-楊堅'],
  ['貞觀', '唐-李世民'],
  ['開元', '唐-李隆基'],
  ['慶曆', '北宋-趙禎'],
  ['紹興', '南宋-趙構'],
  ['至元', '元-忽必烈'],
  ['洪武', '明-朱元璋'],
  ['永樂', '明-朱棣'],
  ['萬曆', '明-朱祤鈞'],
  ['康熙', '清-玄燁'],
  ['乾隆', '清-弘曆'],
];

interface FamousErasProps {
  eras: ChineseEra[];
  emperorsById: Map<string, Emperor>;
}

/** Links to well-known eras. The first one is on the right. */
const FamousEras: React.FC<FamousErasProps> = ({ eras, emperorsById }) => (
  <nav className={classes.list} aria-label="著名年號">
    {FAMOUS_ERAS.map(([name, emperorId]) => {
      const era = eras.find((item) => item.name === name && item.emperor_id === emperorId);
      const emperor = emperorsById.get(emperorId);
      return (
        era &&
        emperor && (
          <Link
            key={emperorId + name}
            className={classes.era}
            to={{ search: new URLSearchParams(toSearchParams({ type: 'name', name })).toString() }}
          >
            <span className={classes.name}>{name}</span>
            <span>{emperor.title ?? emperor.name}</span>
            {/* Only the year, without the month */}
            <span>{toChineseDigits(era.start.replace(/年.*/, '年'))}始</span>
          </Link>
        )
      );
    })}
  </nav>
);

export default FamousEras;
