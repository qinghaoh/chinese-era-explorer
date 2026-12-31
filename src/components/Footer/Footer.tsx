import React from 'react';
import painting from '../../assets/images/streams-footer.webp';
import paintingSmall from '../../assets/images/streams-footer-small.webp';
import classes from './Footer.module.css';

/** The other end of the scroll in the header, and its source */
const Footer: React.FC = () => (
  <footer className={classes.footer}>
    <img
      className={classes.painting}
      src={painting}
      srcSet={`${paintingSmall} 1845w, ${painting} 3689w`}
      // At least 260px high on phones, and 480px on other screens
      sizes="(max-width: 1000px) max(738px, 100vw), max(1362px, 100vw)"
      alt=""
      loading="lazy"
    />
    <p className={classes.credit}>
      畫：
      <a href="https://clevelandart.org/art/1953.126">《溪山無盡圖》</a>
      ，北宋末至金，克利夫蘭藝術博物館藏（CC0）
    </p>
  </footer>
);

export default Footer;
