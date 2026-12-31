import React from 'react';
import classes from './Section.module.css';

interface SectionProps {
  title: string;
  /** Smaller text after the title */
  note?: string;
  children: React.ReactNode;
}

/** A part of the page with a vertical heading on the right, like the pages of old books */
const Section: React.FC<SectionProps> = ({ title, note, children }) => (
  <section className={classes.section}>
    <h2 className={classes.title}>
      {title}
      {note && <small>{note}</small>}
    </h2>
    <div className={classes.content}>{children}</div>
  </section>
);

export default Section;
