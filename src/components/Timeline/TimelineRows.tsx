import React, { memo, useMemo } from 'react';
import {
  TimelineData,
  TimelineEra,
  TimelineRange,
  overlaps,
  packLanes,
} from '../../utils/timelineUtils';
import { getTimelineColor } from '../../utils/colorUtils';
import classes from './Timeline.module.css';

const OTHER_LANE_HEIGHT = 24;
/** The approximate width of a Chinese character in the blocks */
const CHAR_WIDTH = 13.2;
/** Names do not fit next to the short-lived eras in a longer range */
const MAX_YEARS_WITH_NAMES = 420;

const getOtherLabel = ({ era, emperor }: TimelineEra) =>
  `${era.name} ${emperor.dynasty_id === '其他' ? emperor.name : emperor.dynasty_id}`;

interface EraBlockProps {
  item: TimelineEra;
  label: string;
  isSelected: boolean;
  style: React.CSSProperties;
  children?: React.ReactNode;
}

// The chart handles the clicks, because it also needs the clicked year
const EraBlock: React.FC<EraBlockProps> = ({ item, label, isSelected, style, children }) => {
  const [backgroundColor, color] = getTimelineColor(item.era.element);
  return (
    <button
      type="button"
      className={classes.era}
      data-era={item.era.id}
      data-selected={isSelected || undefined}
      data-open={item.isEndUnknown || undefined}
      aria-label={`${label}，${item.era.start}至${item.era.end}`}
      aria-pressed={isSelected}
      style={{ backgroundColor, color, ...style }}
    >
      {children}
    </button>
  );
};

interface TimelineRowsProps {
  data: TimelineData;
  range: TimelineRange;
  /** The width of the lanes in pixels */
  width: number;
  selectedId?: number;
  showOthers: boolean;
}

const TimelineRows: React.FC<TimelineRowsProps> = ({
  data,
  range,
  width,
  selectedId,
  showOthers,
}) => {
  const pixelsPerYear = width / (range.end - range.start);
  const toPixels = (position: number) => (position - range.start) * pixelsPerYear;

  const dynasties = data.dynasties.filter((dynasty) => overlaps(dynasty, range));
  const laneHeight = dynasties.length > 45 ? 20 : 30;

  const hasNames = range.end - range.start <= MAX_YEARS_WITH_NAMES;
  const others = useMemo(() => {
    if (!showOthers) {
      return [];
    }
    const items = data.others
      .filter((item) => overlaps(item, range))
      .map((item) => {
        const start = Math.max(toPixels(item.start), 0);
        const blockWidth = Math.max(toPixels(item.end) - start, 4);
        const label = getOtherLabel(item);
        const labelWidth = hasNames ? label.length * CHAR_WIDTH + 12 : 1;
        return { item, label, start, blockWidth, end: start + blockWidth + labelWidth };
      });
    const lanes = packLanes(items);
    return items.map((item, index) => ({ ...item, lane: lanes[index] }));
  }, [data, range, width, showOthers]);
  const otherLanes = Math.max(0, ...others.map(({ lane }) => lane + 1));

  return (
    <>
      {dynasties.map((dynasty) => {
        const eras = dynasty.eras.filter((era) => overlaps(era, range));
        const lanes = [...new Set(eras.map(({ lane }) => lane))].sort((a, b) => a - b);
        return (
          <div
            key={dynasty.id}
            className={classes.row}
            role="group"
            aria-label={dynasty.id}
            style={{ height: laneHeight * Math.max(lanes.length, 1) }}
          >
            <span className={classes.dynasty}>{dynasty.id}</span>
            <div className={classes.lanes}>
              <div
                className={classes.lifetime}
                style={{
                  top: laneHeight / 2,
                  left: toPixels(dynasty.start),
                  width: (dynasty.end - dynasty.start) * pixelsPerYear,
                }}
              />
              {eras.map((item) => {
                const left = Math.max(toPixels(item.start), 0);
                const fullWidth = Math.min(toPixels(item.end), width) - left;
                return (
                  <EraBlock
                    key={item.era.id}
                    item={item}
                    label={`${dynasty.id} ${item.era.name}`}
                    isSelected={item.era.id === selectedId}
                    style={{
                      left,
                      // The gap separates it from the next era
                      width: Math.max(fullWidth - (fullWidth > 4 ? 1.5 : 0), 1.5),
                      top: lanes.indexOf(item.lane) * laneHeight + 3,
                      height: laneHeight - 6,
                    }}
                  >
                    {fullWidth > item.era.name.length * CHAR_WIDTH + 5 && item.era.name}
                  </EraBlock>
                );
              })}
            </div>
          </div>
        );
      })}

      {otherLanes > 0 && (
        <div role="group" aria-label="起事與割據政權">
          <div className={classes.othersTitle}>起事與割據政權</div>
          <div className={classes.row} style={{ height: otherLanes * OTHER_LANE_HEIGHT + 6 }}>
            <div className={classes.lanes}>
              {others.map(({ item, label, start, blockWidth, lane }) => (
                <React.Fragment key={item.era.id}>
                  <EraBlock
                    item={item}
                    label={label}
                    isSelected={item.era.id === selectedId}
                    style={{
                      left: start,
                      width: blockWidth,
                      top: lane * OTHER_LANE_HEIGHT + 4,
                      height: 16,
                    }}
                  />
                  {hasNames && (
                    <span
                      className={classes.otherLabel}
                      aria-hidden
                      style={{ left: start + blockWidth + 5, top: lane * OTHER_LANE_HEIGHT + 2 }}
                    >
                      {label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}

      {dynasties.length === 0 && otherLanes === 0 && (
        <div className={classes.othersTitle}>此範圍內沒有年號</div>
      )}
    </>
  );
};

// Hovering updates the chart often, but not the rows
export default memo(TimelineRows);
