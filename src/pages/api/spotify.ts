import {
  getSpotifyAccessToken,
  hasSpotifyCredentials,
} from "../../lib/spotify";

export const prerender = false;

const RECENTLY_PLAYED_ENDPOINT =
  "https://api.spotify.com/v1/me/player/recently-played?limit=1";
const NOW_PLAYING_ENDPOINT =
  "https://api.spotify.com/v1/me/player/currently-playing";

function formatTrackResponse(
  track: any,
  isPlaying: boolean,
  extra: Record<string, unknown>,
) {
  return new Response(
    JSON.stringify({
      isPlaying,
      title: track.name,
      artist: track.artists
        .map((artist: { name: string }) => artist.name)
        .join(", "),
      album: track.album.name,
      albumImageUrl: track.album.images[0]?.url,
      songUrl: track.external_urls.spotify,
      trackUri: track.uri,
      trackId: track.id,
      durationMs: track.duration_ms,
      ...extra,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, s-maxage=10, stale-while-revalidate=5",
      },
    },
  );
}

export async function GET() {
  if (!hasSpotifyCredentials()) {
    return new Response(
      JSON.stringify({ error: "Spotify credentials not configured" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  try {
    const { access_token } = await getSpotifyAccessToken();

    const nowPlayingResponse = await fetch(NOW_PLAYING_ENDPOINT, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (nowPlayingResponse.status === 200) {
      const nowPlaying = await nowPlayingResponse.json();
      if (nowPlaying.is_playing && nowPlaying.item) {
        return formatTrackResponse(nowPlaying.item, true, {
          progressMs: nowPlaying.progress_ms,
        });
      }
    }

    const recentlyPlayedResponse = await fetch(RECENTLY_PLAYED_ENDPOINT, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (recentlyPlayedResponse.status === 200) {
      const recentlyPlayed = await recentlyPlayedResponse.json();
      if (recentlyPlayed.items && recentlyPlayed.items.length > 0) {
        return formatTrackResponse(recentlyPlayed.items[0].track, false, {
          playedAt: recentlyPlayed.items[0].played_at,
        });
      }
    }

    return new Response(JSON.stringify({ isPlaying: false, noData: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Failed to fetch Spotify data" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
