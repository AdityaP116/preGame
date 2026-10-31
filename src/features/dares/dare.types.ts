/**
 * Raw data shape returned by the PREGAME Google Sheets Apps Script API.
 */
export interface RawLiveDare {
  id: number | string;
  text: string;
  displayOrder: number;
}

export interface RawFinalBossDare {
  id: string;
  name: string;
  instructions: string;
  displayOrder: number;
}

export interface RawDaresApiResponse {
  liveDares?: RawLiveDare[];
  finalBoss?: RawFinalBossDare[];
}

/**
 * Normalized Dare item ready for UI rendering.
 */
export interface DareItem {
  id: string;
  number: number;
  title: string;
  description: string;
  isFinalBoss: boolean;
  numberLabel?: string;
  locationTip?: string;
}
