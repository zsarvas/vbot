import type { NextApiRequest, NextApiResponse } from 'next';
import { LeaderboardType, PlayerData } from '../../../types/PlayerTypes';

const API_BASE_URL = 'http://165.227.14.250';
const LEADERBOARD_TYPES: LeaderboardType[] = ['1v1', '2v2', '3v3'];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<PlayerData[] | { error: string }>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const requestedType = req.query.type;
  if (typeof requestedType !== 'string' || !LEADERBOARD_TYPES.includes(requestedType as LeaderboardType)) {
    return res.status(400).json({ error: 'Invalid leaderboard type' });
  }
  const type = requestedType as LeaderboardType;

  try {
    const apiKey = process.env.API_KEY;

    if (!apiKey) {
      console.error('API_KEY environment variable is not set');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const response = await fetch(`${API_BASE_URL}/api/leaderboard/${type}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Leaderboard ${type} API error:`, response.status, errorText);
      return res.status(response.status).json({
        error: `Failed to fetch ${type} leaderboard: ${response.statusText}`
      });
    }

    const data = await response.json();
    const leaderboardData = Array.isArray(data) ? data : [];
    const transformedData: PlayerData[] = leaderboardData.map((item: any) => {
      const discordId = typeof item.discordId === 'number'
        ? item.discordId
        : (item.discordId ? parseInt(String(item.discordId), 10) : 0);

      return {
        id: discordId,
        DiscordId: discordId,
        Name: String(item.name || item.mentionName || item.id || ''),
        MMR: typeof item.mmr === 'number'
          ? item.mmr
          : (item.mmr ? parseFloat(String(item.mmr)) : 0),
        Wins: typeof item.numWins === 'number'
          ? item.numWins
          : (item.numWins ? parseInt(String(item.numWins), 10) : 0),
        Losses: typeof item.numLosses === 'number'
          ? item.numLosses
          : (item.numLosses ? parseInt(String(item.numLosses), 10) : 0),
        MatchUID: String(item.matchId || item.MatchUID || ''),
      };
    });

    const sortedData = transformedData.sort((a, b) => (b.MMR || 0) - (a.MMR || 0));
    return res.status(200).json(sortedData);
  } catch (error) {
    console.error(`Error fetching ${type} leaderboard:`, error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : `Failed to fetch ${type} leaderboard`
    });
  }
}