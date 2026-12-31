/* eslint-disable jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions --
  the eras inside the chart are buttons, which can also be used with the keyboard */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useElementSize } from '@mantine/hooks';
import {
  TimelineData,
  TimelineEra,
  TimelineRange,
  getTicks,
  isInUse,
  moveRange,
  yearAt,
  zoomRange,
} from '../../utils/timelineUtils';
import { extractYearFromChineseDateString } from '../../utils/dateUtils';
import { toOrdinal } from '../../utils/yearUtils';
import TimelineRows from './TimelineRows';
import classes from './Timeline.module.css';

/** Moving the pointer less than this is a click */
const DRAG_THRESHOLD = 6;
/** Used before the size of the chart is known */
const DEFAULT_WIDTH = 800;

const formatYear = (year: number) => (year < 0 ? `前${-year}` : String(year));

interface TimelineChartProps {
  data: TimelineData;
  range: TimelineRange;
  year: number;
  selected?: TimelineEra;
  showOthers: boolean;
  onRangeChange: (range: TimelineRange) => void;
  /** Called with the clicked year, and the clicked era if there is one */
  onSelect: (year: number, era?: TimelineEra) => void;
}

interface Hover {
  x: number;
  y: number;
  position: number;
  item?: TimelineEra;
}

const TimelineChart: React.FC<TimelineChartProps> = ({
  data,
  range,
  year,
  selected,
  showOthers,
  onRangeChange,
  onSelect,
}) => {
  const { ref: axisRef, width: axisWidth } = useElementSize();
  const width = axisWidth || DEFAULT_WIDTH;
  const bodyRef = useRef<HTMLDivElement>(null);
  const wasDragged = useRef(false);
  const stopDragging = useRef<() => void>();
  const [isDragging, setIsDragging] = useState(false);
  const [hover, setHover] = useState<Hover | null>(null);

  const itemsById = useMemo(
    () =>
      new Map(
        [...data.dynasties.flatMap(({ eras }) => eras), ...data.others].map((item) => [
          String(item.era.id),
          item,
        ])
      ),
    [data]
  );

  const toPercent = (position: number) =>
    ((position - range.start) / (range.end - range.start)) * 100;
  // Keeps the labels of the axis inside the chart
  const toLabelPercent = (position: number) => Math.min(Math.max(toPercent(position), 5), 95);

  const getPosition = (clientX: number) => {
    const rect = axisRef.current?.getBoundingClientRect();
    return rect?.width
      ? range.start + ((clientX - rect.left) / rect.width) * (range.end - range.start)
      : range.start;
  };
  const getItem = (target: EventTarget) => {
    const id = (target as Element).closest<HTMLElement>('[data-era]')?.dataset.era;
    return id === undefined ? undefined : itemsById.get(id);
  };

  // React listens to the wheel passively, so it cannot stop the page from scrolling
  const handleWheel = useRef<(event: WheelEvent) => void>();
  handleWheel.current = (event) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      onRangeChange(
        zoomRange(range, event.deltaY > 0 ? 1.15 : 1 / 1.15, getPosition(event.clientX))
      );
    } else if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      onRangeChange(moveRange(range, (event.deltaX / width) * (range.end - range.start)));
    }
  };
  useEffect(() => {
    const body = bodyRef.current;
    const listener = (event: WheelEvent) => handleWheel.current?.(event);
    body?.addEventListener('wheel', listener, { passive: false });
    return () => {
      body?.removeEventListener('wheel', listener);
      stopDragging.current?.();
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent) => {
    wasDragged.current = false;
    if (event.button !== 0) {
      return;
    }
    const startX = event.clientX;
    const yearsPerPixel = (range.end - range.start) / width;

    const handleMove = (moveEvent: PointerEvent) => {
      const distance = moveEvent.clientX - startX;
      if (wasDragged.current || Math.abs(distance) >= DRAG_THRESHOLD) {
        wasDragged.current = true;
        setIsDragging(true);
        setHover(null);
        onRangeChange(moveRange(range, -distance * yearsPerPixel));
      }
    };
    const stop = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    stopDragging.current = stop;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  const handleClick = (event: React.MouseEvent) => {
    const item = getItem(event.target);
    const isKeyboard = event.detail === 0;
    if (isKeyboard && item) {
      const start = extractYearFromChineseDateString(item.era.start)!;
      onSelect(isInUse(item, year) ? year : start, item);
      return;
    }
    const position = getPosition(event.clientX);
    if (wasDragged.current || (!item && position < range.start)) {
      return;
    }
    let clickedYear = yearAt(position);
    if (item) {
      // The block can be wider than the era, e.g. if it was only used for a month
      const start = extractYearFromChineseDateString(item.era.start)!;
      const end = extractYearFromChineseDateString(item.era.end) ?? start;
      clickedYear = Math.min(Math.max(clickedYear, start), end);
    }
    onSelect(clickedYear, item);
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    if (isDragging || event.pointerType === 'touch') {
      return;
    }
    const position = getPosition(event.clientX);
    setHover(
      position < range.start
        ? null
        : { x: event.clientX, y: event.clientY, position, item: getItem(event.target) }
    );
  };

  const yearPosition = toOrdinal(year) + 0.5;
  const isYearVisible = yearPosition >= range.start && yearPosition < range.end;
  const pixelsPerYear = width / (range.end - range.start);
  const ticks = getTicks(range, width).filter((tick) => {
    const percent = toPercent(toOrdinal(tick) + 0.5);
    const isNearYear = Math.abs(toOrdinal(tick) - toOrdinal(year)) * pixelsPerYear < 42;
    return percent > 3 && percent < 97 && !(isYearVisible && isNearYear);
  });

  return (
    <div className={classes.chart}>
      <div className={classes.axis} ref={axisRef} aria-hidden>
        {ticks.map((tick) => (
          <span key={tick} style={{ left: `${toPercent(toOrdinal(tick) + 0.5)}%` }}>
            {formatYear(tick)}
          </span>
        ))}
        {isYearVisible && (
          <span className={classes.axisYear} style={{ left: `${toLabelPercent(yearPosition)}%` }}>
            {formatYear(year)}
          </span>
        )}
        {hover && (
          <span
            className={classes.axisHover}
            style={{ left: `${toLabelPercent(hover.position)}%` }}
          >
            {formatYear(yearAt(hover.position))}
          </span>
        )}
      </div>

      <div
        ref={bodyRef}
        className={classes.body}
        data-dragging={isDragging || undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHover(null)}
        onClick={handleClick}
      >
        <TimelineRows
          data={data}
          range={range}
          width={width}
          selectedId={selected?.era.id}
          showOthers={showOthers}
        />
        <div className={classes.lines}>
          {isYearVisible && (
            <div className={classes.yearLine} style={{ left: `${toPercent(yearPosition)}%` }} />
          )}
          {hover && (
            <div className={classes.hoverLine} style={{ left: `${toPercent(hover.position)}%` }} />
          )}
        </div>
      </div>

      {hover?.item && (
        <div
          className={classes.tooltip}
          style={{
            left: Math.min(hover.x + 14, window.innerWidth - 270),
            ...(hover.y > window.innerHeight - 120
              ? { bottom: window.innerHeight - hover.y + 10 }
              : { top: hover.y + 16 }),
          }}
        >
          <strong>{hover.item.era.name}</strong> {hover.item.emperor.dynasty_id}
          <br />
          {hover.item.era.start} - {hover.item.era.end}
          <br />
          {hover.item.emperor.title} {hover.item.emperor.name}
        </div>
      )}
    </div>
  );
};

export default TimelineChart;
