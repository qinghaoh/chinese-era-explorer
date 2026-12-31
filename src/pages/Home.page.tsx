import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { Text } from '@mantine/core';
import Hero from '../components/Hero/Hero';
import Footer from '../components/Footer/Footer';
import Section from '../components/Section/Section';
import FamousEras from '../components/FamousEras/FamousEras';
import { ChineseEra, Emperor, Search, TimelineView } from '../types';
import {
  parseSearch,
  parseTimeline,
  toSearchParams,
  toTimelineParams,
} from '../utils/searchParams';
import { findEras } from '../utils/searchUtils';
import classes from './Home.module.css';

const SearchTabs = lazy(() => import('../components/SearchForm/SearchTabs'));
const Timeline = lazy(() => import('../components/Timeline/Timeline'));
const EraResults = lazy(() => import('../components/EraComponents/EraResults'));

export function HomePage() {
  // Data loaded from JSON files
  const [erasData, setErasData] = useState<ChineseEra[]>([]);
  const [emperorsData, setEmperorsData] = useState<Emperor[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    import('../data/eras.json')
      .then((data) => {
        setErasData(data.default);
      })
      .catch((err) => {
        setError(`Failed to load eras data: ${err.message}`);
      });

    import('../data/emperors.json')
      .then((data) => {
        setEmperorsData(data.default);
      })
      .catch((err) => {
        setError(`Failed to load emperors data: ${err.message}`);
      });
  }, []);

  // Searching before the data is loaded would wrongly report no results
  const isDataLoaded = erasData.length > 0 && emperorsData.length > 0;

  // Each Chinese era has one and only one emperor.
  const emperorsById = useMemo(
    () => new Map(emperorsData.map((emperor) => [emperor.id, emperor])),
    [emperorsData]
  );

  // The search is stored in the address of the page, so that it can be shared and the
  // back button returns to the previous search.
  const [searchParams, setSearchParams] = useSearchParams();
  const timelineView = useMemo(() => parseTimeline(searchParams), [searchParams]);
  const search = useMemo(
    () => (timelineView ? null : parseSearch(searchParams)),
    [timelineView, searchParams]
  );

  // null without a search
  const eraResults = useMemo(
    () => (search && isDataLoaded ? findEras(search, erasData, emperorsData) : null),
    [search, isDataLoaded, erasData, emperorsData]
  );

  // The links are below the results, so show the form and the results after each search.
  // A shared link opens at the top, and the back button returns to the previous position.
  const mainRef = useRef<HTMLElement>(null);
  const { key: locationKey } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (search && navigationType !== 'POP') {
      mainRef.current?.scrollIntoView();
    }
  }, [locationKey]);

  const handleSearch = (newSearch: Search) => {
    const newParams = new URLSearchParams(toSearchParams(newSearch));
    // Repeating a search should not add another step to the browser history
    setSearchParams(newParams, { replace: newParams.toString() === searchParams.toString() });
  };

  // Opening the timeline again returns to the same years
  const lastTimelineView = useRef<TimelineView | null>(null);
  const handleTimelineToggle = (isOpen: boolean) => {
    const lastView = lastTimelineView.current;
    if (isOpen) {
      setSearchParams(lastView ? toTimelineParams(lastView) : { timeline: '' });
    } else {
      setSearchParams({});
    }
  };
  // Moving the timeline should not add steps to the browser history
  const handleTimelineViewChange = (view: TimelineView) => {
    lastTimelineView.current = view;
    setSearchParams(toTimelineParams(view), { replace: true });
  };

  if (error) {
    return <div>Error: {error}</div>; // Displaying the error in the UI
  }

  return (
    <>
      <Hero />
      <main ref={mainRef} className={classes.main}>
        <Suspense fallback={<div>搜索界面加載中...</div>}>
          {isDataLoaded ? (
            <SearchTabs
              search={search}
              onSearch={handleSearch}
              onTimelineToggle={handleTimelineToggle}
              timeline={
                timelineView && (
                  <Suspense fallback={<div>時間軸加載中...</div>}>
                    <Timeline
                      eras={erasData}
                      emperors={emperorsData}
                      view={timelineView}
                      onViewChange={handleTimelineViewChange}
                    />
                  </Suspense>
                )
              }
            />
          ) : (
            <div>搜索界面加載中...</div>
          )}
        </Suspense>

        {eraResults?.length === 0 && (
          <Text ta="center" size="xl" my={48} role="status">
            沒有找到符合條件的年號
          </Text>
        )}

        {eraResults && eraResults.length > 0 && (
          <Suspense fallback={<div>搜索結果加載中...</div>}>
            <EraResults
              // Returns to the first page on a new search
              key={searchParams.toString()}
              results={eraResults}
              emperorsById={emperorsById}
            />
          </Suspense>
        )}

        {isDataLoaded && !timelineView && (
          <Section title="著名年號">
            <FamousEras eras={erasData} emperorsById={emperorsById} />
          </Section>
        )}
      </main>
      <Footer />
    </>
  );
}
