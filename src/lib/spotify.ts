const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";

export interface SpotifyTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export function hasSpotifyCredentials(): boolean {
  return Boolean(
    import.meta.env.SPOTIFY_CLIENT_ID &&
      import.meta.env.SPOTIFY_CLIENT_SECRET &&
      import.meta.env.SPOTIFY_REFRESH_TOKEN,
  );
}

/**
 * Exchanges the configured refresh token for a fresh Spotify OAuth access token.
 */
export async function getSpotifyAccessToken(): Promise<SpotifyTokenResponse> {
  const clientId = import.meta.env.SPOTIFY_CLIENT_ID;
  const clientSecret = import.meta.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = import.meta.env.SPOTIFY_REFRESH_TOKEN;

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  return response.json();
}
