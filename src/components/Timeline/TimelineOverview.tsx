import React, { useMemo, useRef } from 'react';
import {
  LIMITS,
  TimelineDynasty,
  TimelineRange,
  clampRange,
  packLanes,
} from '../../utils/timelineUtils';
import { getTimelineColor } from '../../utils/colorUtils';
import classes from './Timeline.module.css';

const LANE_HEIGHT = 5;
const LABELS = [1, 500, 1000, 1500, 1900];

const toPercent = (position: number) =>
  ((position - LIMITS.start) / (LIMITS.end - LIMITS.start)) * 100;

interface TimelineOverviewProps {
  dynasties: TimelineDynasty[];
  range: TimelineRange;
  onRangeChange: (range: TimelineRange) => void;
}

/** A small map of all the dynasties, which shows and moves the displayed range */
const TimelineOverview: React.FC<TimelineOverviewProps> = ({ dynasties, range, onRangeChange }) => {
  const isPressed = useRef(false);

  const { bars, laneCount } = useMemo(() => {
    const lanes = packLanes(dynasties.map(({ start, end }) => ({ start, end: end + 2 })));
    return {
      laneCount: Math.max(0, ...lanes) + 1,
      bars: dynasties.map(({ id, start, end, eras }, index) => {
        const { element } = eras[0].era;
        return (
          <div
            key={id}
            className={classes.overviewBar}
            style={{
              left: `${toPercent(start)}%`,
              width: `${toPercent(end) - toPercent(start)}%`,
              top: 4 + lanes[index] * LANE_HEIGHT,
              // White would not be visible without a border
              backgroundColor: element === '金' ? '#adb5bd' : getTimelineColor(element)[0],
            }}
          />
        );
      }),
    };
  }, [dynasties]);

  const moveTo = (event: React.PointerEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const middle =
      LIMITS.start + ((event.clientX - rect.left) / rect.width) * (LIMITS.end - LIMITS.start);
    const half = (range.end - range.start) / 2;
    onRangeChange(clampRange({ start: middle - half, end: middle + half }));
  };
  const release = () => {
    isPressed.current = false;
  };

  // The buttons above it do the same, so it is hidden from screen readers
  return (
    <div
      aria-hidden
      className={classes.overview}
      style={{ height: laneCount * LANE_HEIGHT + 28 }}
      onPointerDown={(event) => {
        isPressed.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event);
      }}
      onPointerMove={(event) => isPressed.current && moveTo(event)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {bars}
      {LABELS.map((year) => (
        <span key={year} style={{ left: `${toPercent(year)}%` }}>
          {year}
        </span>
      ))}
      <div
        className={classes.overviewRange}
        style={{
          left: `${toPercent(range.start)}%`,
          width: `${toPercent(range.end) - toPercent(range.start)}%`,
        }}
      />
    </div>
  );
};

export default TimelineOverview;
