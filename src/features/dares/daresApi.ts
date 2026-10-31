import type {
  RawDaresApiResponse,
  DareItem,
} from './dare.types';

export const DARES_API_ENDPOINT: string =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DARES_API_ENDPOINT) ||
  'https://script.google.com/macros/s/AKfycbxljy6Z3ratfJD-QPi3clSJv0VGV4CnhOq8X2E0pealyJHV_Wvd-QNk0Hon-OLidzmX/exec';


/**
 * Normalizes raw dare text into a clean title and description.
 *
 * Examples from the Google Sheet:
 * 1. "ACT LIKE AN ALIEN — Alien wobbles in, sniffs..." -> title: "ACT LIKE AN ALIEN", desc: "Alien wobbles in..."
 * 2. "CALL YOUR CRUSH. Ask: “Be honest...”" -> title: "CALL YOUR CRUSH", desc: "Ask: “Be honest...”"
 * 3. "TEXT YOUR CRUSH: “We need to stop...”" -> title: "TEXT YOUR CRUSH", desc: "“We need to stop...”"
 * 4. Single sentence dares -> title: text, desc: ""
 */
export function parseLiveDareText(rawText: string): { title: string; description: string } {
  const text = (rawText || '').trim();
  if (!text) {
    return { title: '', description: '' };
  }

  // 1. Dash delimiter: "TITLE — Description" (supports em dash —, en dash –, hyphen -)
  const dashMatch = text.match(/^(.+?)\s+[—–-]\s+(.+)$/s);
  if (dashMatch) {
    return {
      title: dashMatch[1].trim(),
      description: dashMatch[2].trim(),
    };
  }

  // 2. Colon delimiter after an uppercase instruction header: "ACTION: Details"
  const colonMatch = text.match(/^([A-Z0-9\s/'’]{3,35}):\s+(.+)$/s);
  if (colonMatch) {
    return {
      title: colonMatch[1].trim(),
      description: colonMatch[2].trim(),
    };
  }

  // 3. Period delimiter after an uppercase instruction header: "CALL YOUR CRUSH. Details"
  const periodMatch = text.match(/^([A-Z0-9\s/'’]{3,35})\.\s+(.+)$/s);
  if (periodMatch) {
    return {
      title: periodMatch[1].trim(),
      description: periodMatch[2].trim(),
    };
  }

  // 4. First sentence split if there are multiple sentences
  const sentenceMatch = text.match(/^([^.!?]+[.!?])\s+(.+)$/s);
  if (sentenceMatch && sentenceMatch[1].length <= 65) {
    return {
      title: sentenceMatch[1].replace(/[.!?]$/, '').trim(),
      description: sentenceMatch[2].trim(),
    };
  }

  // 5. Fallback: single sentence dare
  return {
    title: text,
    description: '',
  };
}

/**
 * Normalizes the raw API response from Google Sheets into the exact DareItem[]
 * format expected by the approved PREGAME Dares UI.
 *
 * Rules:
 * - Render liveDares ordered by displayOrder ascending.
 * - Render finalBoss ordered by displayOrder ascending at the climax of the continuous list.
 * - Mark finalBoss with isFinalBoss: true and numberLabel: "BOSS 01", "BOSS 02", etc.
 */
export function normalizeDaresResponse(data: RawDaresApiResponse): {
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
} {
  const liveRaw = Array.isArray(data.liveDares) ? data.liveDares : [];
  const bossRaw = Array.isArray(data.finalBoss) ? data.finalBoss : [];

  // Sort liveDares according to displayOrder ascending
  const sortedLive = [...liveRaw].sort(
    (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
  );

  // Sort finalBoss according to displayOrder ascending
  const sortedBoss = [...bossRaw].sort(
    (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
  );

  const mappedLive: DareItem[] = sortedLive.map((item) => {
    const { title, description } = parseLiveDareText(item.text);
    const order = Number(item.displayOrder) || 1;
    return {
      id: String(item.id ?? `live-${order}`),
      number: order,
      title: title || item.text,
      description,
      isFinalBoss: false,
    };
  });

  const mappedBoss: DareItem[] = sortedBoss.map((item) => {
    const order = Number(item.displayOrder) || 1;
    const formattedOrder = String(order).padStart(2, '0');
    return {
      id: item.id || `boss-${order}`,
      number: order,
      numberLabel: `BOSS ${formattedOrder}`,
      title: item.name || `Final Boss ${formattedOrder}`,
      description: item.instructions || '',
      isFinalBoss: true,
    };
  });

  return {
    dares: [...mappedLive, ...mappedBoss],
    liveCount: mappedLive.length,
    bossCount: mappedBoss.length,
  };
}

let inflightDaresPromise: Promise<{
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
}> | null = null;

/**
 * Fetches the current live dares from the Google Sheets Apps Script API.
 * Google Apps Script 302 redirects are followed automatically.
 * In-flight requests are deduplicated to protect backend quota.
 */
export async function fetchLiveDares(): Promise<{
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
}> {
  if (inflightDaresPromise) {
    return inflightDaresPromise;
  }

  inflightDaresPromise = (async () => {
    try {
      const response = await fetch(DARES_API_ENDPOINT, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch PREGAME dares (HTTP ${response.status})`);
      }

      const data = (await response.json()) as RawDaresApiResponse;
      return normalizeDaresResponse(data);
    } finally {
      inflightDaresPromise = null;
    }
  })();

  return inflightDaresPromise;
}
