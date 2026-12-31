import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Container, Grid, Text } from '@mantine/core';
import Hero from '../components/Hero/Hero';
import BambooSlips from '../components/BambooSlips/BambooSlips';
import { ChineseEra, Emperor, Search, TimelineView } from '../types';
import {
  parseSearch,
  parseTimeline,
  toSearchParams,
  toTimelineParams,
} from '../utils/searchParams';
import { findEras } from '../utils/searchUtils';

const SearchTabs = lazy(() => import('../components/SearchForm/SearchTabs'));
const ChineseEraCard = lazy(() => import('../components/EraComponents/ChineseEraCard'));
const Timeline = lazy(() => import('../components/Timeline/Timeline'));
const Pagination = lazy(() => import('../components/EraComponents/Pagination'));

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

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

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

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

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

  const handleItemsPerPageChange = (value: number) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  // Pagination controls
  const lastPageIndex = currentPage * itemsPerPage;
  const firstPageIndex = lastPageIndex - itemsPerPage;
  const currentEraResults = (eraResults ?? []).slice(firstPageIndex, lastPageIndex);

  // Function to change page
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  if (error) {
    return <div>Error: {error}</div>; // Displaying the error in the UI
  }

  return (
    <>
      <Hero />
      <Container component="main" size="xl" my={36}>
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

        {isDataLoaded && !search && !timelineView && (
          <BambooSlips eras={erasData} emperorsById={emperorsById} />
        )}

        {currentEraResults.length > 0 && (
          <>
            <Grid gutter={{ base: 5, xs: 'md', md: 'xl', xl: 50 }} my="xl">
              {currentEraResults.map(({ era, year }) => {
                const emperor = emperorsById.get(era.emperor_id);
                return (
                  emperor && (
                    <Grid.Col span={{ base: 12, md: 6, lg: 4 }} key={era.id}>
                      <Suspense fallback={<div>搜索結果加載中...</div>}>
                        <ChineseEraCard era={era} emperor={emperor} year={year} />
                      </Suspense>
                    </Grid.Col>
                  )
                );
              })}
            </Grid>

            <Suspense fallback={<div>頁碼加載中...</div>}>
              <Pagination
                itemsPerPage={itemsPerPage}
                totalItems={eraResults?.length ?? 0}
                paginate={paginate}
                currentPage={currentPage}
                setItemsPerPage={handleItemsPerPageChange}
              />
            </Suspense>
          </>
        )}
      </Container>
    </>
  );
}
