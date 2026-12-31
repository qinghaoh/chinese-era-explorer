import React from 'react';
import header from '../../assets/images/streams-header.webp';
import headerPhone from '../../assets/images/streams-header-phone.webp';
import headerSmall from '../../assets/images/streams-header-small.webp';
import classes from './Hero.module.css';

const TITLE = ['中國年號', '查詢'];

/** The title of the site, written on the left end of the scroll 溪山無盡圖 */
const Hero: React.FC = () => (
  <header className={classes.hero}>
    <picture>
      <source media="(max-width: 600px)" srcSet={headerPhone} />
      <img
        className={classes.painting}
        src={header}
        srcSet={`${headerSmall} 1928w, ${header} 3855w`}
        // At least 640px high
        sizes="max(1898px, 100vw)"
        alt=""
      />
    </picture>
    <h1 className={classes.title} aria-label={TITLE.join('')}>
      {TITLE.map((column) => (
        <span key={column}>{column}</span>
      ))}
    </h1>
    <p className={classes.lead}>收錄一千三百個年號</p>
  </header>
);

export default Hero;
