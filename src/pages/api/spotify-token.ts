import {
  getSpotifyAccessToken,
  hasSpotifyCredentials,
} from "../../lib/spotify";

export const prerender = false;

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
    const data = await getSpotifyAccessToken();

    if (data.error) {
      return new Response(JSON.stringify({ error: data.error_description }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        access_token: data.access_token,
        expires_in: data.expires_in,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "private, max-age=3000",
        },
      },
    );
  } catch (error) {
    console.error("Token error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to get access token" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
