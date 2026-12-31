import React, { useRef, useState } from 'react';
import { Emperor, SearchResult } from '../../types';
import { toChineseNumber } from '../../utils/yearUtils';
import Section from '../Section/Section';
import ChineseEraCard from './ChineseEraCard';
import Pagination, { PAGE_SIZES } from './Pagination';
import classes from './EraResults.module.css';

interface EraResultsProps {
  /** At least one era */
  results: SearchResult[];
  emperorsById: Map<string, Emperor>;
}

/** The eras found by a search, in pages */
const EraResults: React.FC<EraResultsProps> = ({ results, emperorsById }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PAGE_SIZES[0]);
  const topRef = useRef<HTMLDivElement>(null);

  const firstIndex = (currentPage - 1) * itemsPerPage;
  const { name } = results[0].era;
  const hasSameName = results.every(({ era }) => era.name === name);

  return (
    <div ref={topRef}>
      <Section
        title={hasSameName ? name : '搜索結果'}
        note={`共${toChineseNumber(results.length)}條`}
      >
        <div className={classes.results}>
          {results.slice(firstIndex, firstIndex + itemsPerPage).map(({ era, year }) => {
            const emperor = emperorsById.get(era.emperor_id);
            return (
              emperor && <ChineseEraCard key={era.id} era={era} emperor={emperor} year={year} />
            );
          })}
        </div>
        {results.length > PAGE_SIZES[0] && (
          <div className={classes.pagination}>
            <Pagination
              itemsPerPage={itemsPerPage}
              totalItems={results.length}
              currentPage={currentPage}
              paginate={(page) => {
                setCurrentPage(page);
                // The buttons are far below the first result
                topRef.current?.scrollIntoView();
              }}
              setItemsPerPage={(value) => {
                setItemsPerPage(value);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </Section>
    </div>
  );
};

export default EraResults;
