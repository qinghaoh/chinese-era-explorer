import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionIcon, Button, Checkbox, Group, Paper, Text, TextInput, Title } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconMinus, IconPlus } from '@tabler/icons-react';
import { ChineseEra, Dynasty, Emperor, TimelineView } from '../../types';
import {
  DEFAULT_VIEW,
  PERIODS,
  TimelineEra,
  TimelineRange,
  buildTimeline,
  clampRange,
  findErasInUse,
  isInUse,
  moveRange,
  overlaps,
  parseYear,
  toRange,
  toView,
  yearAt,
  zoomRange,
} from '../../utils/timelineUtils';
import { formatCommonYear, formatYearOfEra, toOrdinal } from '../../utils/yearUtils';
import { getElementColor, elementColors } from '../../utils/colorUtils';
import ChineseEraCard from '../EraComponents/ChineseEraCard';
import TimelineChart from './TimelineChart';
import TimelineOverview from './TimelineOverview';
import classes from './Timeline.module.css';

const NARROW_SCREEN = 600;
/** The most years displayed around a year entered by the user */
const MAX_YEARS_AROUND = 160;

const aroundYear = (year: number, length: number) =>
  clampRange({ start: toOrdinal(year) - length / 2, end: toOrdinal(year) + length / 2 });

/** Fills in the years that the link does not include */
function getInitialView(view: Partial<TimelineView>): { range: TimelineRange; year: number } {
  const { startYear, endYear } = view;
  const year = yearAt(toOrdinal(view.year ?? DEFAULT_VIEW.year));
  if (startYear !== undefined && endYear !== undefined) {
    return { range: toRange({ startYear, endYear, year }), year };
  }
  if (window.innerWidth < NARROW_SCREEN) {
    return { range: aroundYear(year, 45), year };
  }
  return { range: view.year ? aroundYear(year, 140) : toRange(DEFAULT_VIEW), year };
}

const toKey = ({ startYear, endYear, year }: Partial<TimelineView>) =>
  [startYear, endYear, year].join();

const formatEraName = (item: TimelineEra, year: number) =>
  formatYearOfEra(item.era, year) ?? '年號不詳';

interface TimelineProps {
  eras: ChineseEra[];
  emperors: Emperor[];
  /** The years in the address of the page */
  view: Partial<TimelineView>;
  /** Called shortly after the user stops moving the timeline */
  onViewChange: (view: TimelineView) => void;
}

const Timeline: React.FC<TimelineProps> = ({ eras, emperors, view, onViewChange }) => {
  const [dynasties, setDynasties] = useState<Dynasty[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    import('../../data/dynasties.json')
      .then((data) => setDynasties(data.default as Dynasty[]))
      .catch((err) => setError(`Failed to load dynasties data: ${err.message}`));
  }, []);
  const data = useMemo(
    () => dynasties && buildTimeline(eras, emperors, dynasties),
    [eras, emperors, dynasties]
  );

  const [{ range, year }, setPosition] = useState(() => getInitialView(view));
  const [clicked, setClicked] = useState<TimelineEra>();
  const [showOthers, setShowOthers] = useState(false);
  const [yearText, setYearText] = useState('');
  const [yearError, setYearError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const setRange = (newRange: TimelineRange) =>
    setPosition((position) => ({ ...position, range: newRange }));

  // The address is updated with a delay, because browsers limit how often it can change
  const addressKey = useRef(toKey(view));
  useEffect(() => {
    const newView = toView(range, year);
    if (toKey(newView) === addressKey.current) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      addressKey.current = toKey(newView);
      onViewChange(newView);
    }, 300);
    return () => clearTimeout(timeout);
  }, [range, year]);

  // The address was changed by something else, e.g. the back button
  useEffect(() => {
    if (toKey(view) !== addressKey.current) {
      addressKey.current = toKey(view);
      setPosition(getInitialView(view));
    }
  }, [view]);

  const erasInUse = useMemo(() => (data ? findErasInUse(data, year) : []), [data, year]);
  // The card always shows an era in use in the selected year
  const selected = clicked && isInUse(clicked, year) ? clicked : erasInUse[0];

  if (error) {
    return <Text c="red">{error}</Text>;
  }
  if (!data) {
    return <Text>時間軸加載中...</Text>;
  }

  const handleJump = (event: React.FormEvent) => {
    event.preventDefault();
    const newYear = parseYear(yearText);
    if (newYear === null) {
      setYearError('請輸入前140至1945之間的年份');
      return;
    }
    const length = Math.min(range.end - range.start, MAX_YEARS_AROUND);
    setPosition({ range: aroundYear(newYear, length), year: newYear });
  };

  const step = (range.end - range.start) * 0.4;
  const middle = (range.start + range.end) / 2;
  const tools = [
    { label: '較早', Icon: IconChevronLeft, getRange: () => moveRange(range, -step) },
    { label: '較晚', Icon: IconChevronRight, getRange: () => moveRange(range, step) },
    { label: '縮小', Icon: IconMinus, getRange: () => zoomRange(range, 1 / 0.6, middle) },
    { label: '放大', Icon: IconPlus, getRange: () => zoomRange(range, 0.6, middle) },
  ];
  const currentView = toView(range, year);
  const otherCount = data.others.filter((era) => overlaps(era, range)).length;

  return (
    <div>
      <div className={classes.toolbar}>
        <div className={classes.periods} role="group" aria-label="時期">
          {PERIODS.map((period) => {
            const isCurrent =
              period.startYear === currentView.startYear && period.endYear === currentView.endYear;
            return (
              <Button
                key={period.name}
                size="md"
                px={10}
                fw={400}
                variant={isCurrent ? 'filled' : 'default'}
                aria-pressed={isCurrent}
                onClick={() => setPosition({ range: toRange(period), year: period.year })}
              >
                {period.name}
              </Button>
            );
          })}
        </div>
        <form onSubmit={handleJump} noValidate>
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <TextInput
              size="md"
              w={116}
              aria-label="年份"
              placeholder="如 前139"
              value={yearText}
              error={yearError}
              onChange={(event) => {
                setYearText(event.currentTarget.value);
                setYearError(null);
              }}
            />
            <Button type="submit" size="md" px="sm" fw={400} variant="default">
              跳至年份
            </Button>
          </Group>
        </form>
        <Group gap="xs" wrap="nowrap">
          {tools.map(({ label, Icon, getRange }) => (
            <ActionIcon
              key={label}
              size={42}
              variant="default"
              aria-label={label}
              title={label}
              onClick={() => setRange(getRange())}
            >
              <Icon size={18} />
            </ActionIcon>
          ))}
        </Group>
      </div>

      <TimelineOverview dynasties={data.dynasties} range={range} onRangeChange={setRange} />

      <div className={classes.columns}>
        <div>
          <TimelineChart
            data={data}
            range={range}
            year={year}
            selected={selected}
            showOthers={showOthers}
            onRangeChange={setRange}
            onSelect={(newYear, item) => {
              setPosition({ range, year: newYear });
              if (item) {
                setClicked(item);
              }
            }}
          />
          {selected && (
            // The card is below the chart on small screens
            <button
              type="button"
              className={classes.summary}
              onClick={() => cardRef.current?.scrollIntoView({ block: 'start' })}
            >
              <strong>
                {formatEraName(selected, year)} = {formatCommonYear(year)}
              </strong>
              <span>{selected.emperor.dynasty_name}</span>
              <span>
                {selected.emperor.title} {selected.emperor.name}
              </span>
            </button>
          )}
          <div className={classes.legend}>
            德運：
            {(['火', '土', '木', '金', '水'] as const).map((element) => (
              <span key={element}>
                <i style={{ backgroundColor: elementColors[element][0] }} />
                {element}
              </span>
            ))}
            <span>
              <i style={{ backgroundColor: getElementColor(null)[0] }} />
              無記載
            </span>
            <span>
              <i data-open style={{ backgroundColor: getElementColor(null)[0] }} />
              結束年份不詳
            </span>
          </div>
          <Checkbox
            my="sm"
            size="md"
            label={`顯示起事與割據政權（此範圍內 ${otherCount} 個年號）`}
            checked={showOthers}
            onChange={(event) => setShowOthers(event.currentTarget.checked)}
          />
          <Text size="sm" c="gray.7">
            另有 {data.undatedCount} 個年號起始年份不詳，未列入時間軸，可在「按年號搜索」中查詢。
          </Text>
        </div>

        <div className={classes.side}>
          <div ref={cardRef} className={classes.card}>
            {selected && (
              <ChineseEraCard era={selected.era} emperor={selected.emperor} year={year} />
            )}
          </div>
          <Paper p="md" bg="var(--paper-light)" withBorder>
            <Title order={2} size="h4" mb="xs" aria-live="polite">
              {formatCommonYear(year)}：{erasInUse.length} 個年號
            </Title>
            <ul className={classes.list}>
              {erasInUse.map((item) => (
                <li key={item.era.id}>
                  <button
                    type="button"
                    aria-pressed={item === selected}
                    onClick={() => setClicked(item)}
                  >
                    <i style={{ backgroundColor: getElementColor(item.era.element)[0] }} />
                    <span>{formatEraName(item, year)}</span>
                    <span>
                      {item.emperor.dynasty_id === '其他'
                        ? item.emperor.name
                        : item.emperor.dynasty_id}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Paper>
        </div>
      </div>
    </div>
  );
};

export default Timeline;
