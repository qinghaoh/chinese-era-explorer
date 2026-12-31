export type ElementType = '金' | '木' | '水' | '火' | '土';

export interface ChineseEra {
  id: number;
  name: string;
  start: string;
  end: string;
  remark?: string | null;
  emperor_id: string;
  element?: string | null;
  /** The year of the era in `start`, if it is not 元年 because an earlier count was continued */
  first_year?: number;
}

export interface Emperor {
  /** Dynasty and name, e.g. 明-朱元璋. Also the name of the avatar file. */
  id: string;
  dynasty_id: string;
  dynasty_name: string;
  title?: string;
  name: string;
  first_regnal_year?: string;
  final_regnal_year?: string;
}

export interface Dynasty {
  /** The displayed name, e.g. 明 or 漢（赤眉軍） */
  id: string;
  name: string;
  emperors: [string, string][];
  group: string;
  display_name?: string;
}

/** An era, and the year of the common era if the search was for a single year */
export interface SearchResult {
  era: ChineseEra;
  year?: number;
}

/** The years displayed on the timeline, and the selected year. BC years are negative. */
export interface TimelineView {
  startYear: number;
  endYear: number;
  year: number;
}

/** BC years are negative. An empty dynasty or emperor matches everything. */
export type Search =
  | { type: 'name'; name: string }
  | { type: 'years'; startYear: number; endYear: number }
  | { type: 'emperor'; dynasty: string; emperor: string };
