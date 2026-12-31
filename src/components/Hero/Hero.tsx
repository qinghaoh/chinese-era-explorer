import React from 'react';
import classes from './Hero.module.css';
import inscription from './inscription.json';

/** The title of the site on a rubbing of a stone inscription, which lists eras from 建元 to 宣統 */
const Hero: React.FC = () => (
  <header className={classes.hero}>
    <div className={classes.stone}>
      <div className={classes.inscription} aria-hidden>
        {inscription.join('')}
      </div>
      <div className={classes.heading}>
        <h1 className={classes.title}>中國年號查詢</h1>
        <span className={classes.seal} aria-hidden>
          紀元
        </span>
      </div>
    </div>
  </header>
);

export default Hero;
