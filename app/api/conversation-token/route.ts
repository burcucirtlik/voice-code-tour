// Runs on the server, so the API key never reaches the browser.
// The browser gets a short-lived conversation token instead.
export async function GET() {
  const { ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID } = process.env;
  if (!ELEVENLABS_API_KEY || !ELEVENLABS_AGENT_ID) {
    return Response.json({ error: "Set ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID in .env.local" }, { status: 500 });
  }

  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${ELEVENLABS_AGENT_ID}`,
    { headers: { "xi-api-key": ELEVENLABS_API_KEY } },
  );
  if (!res.ok) {
    return Response.json({ error: `ElevenLabs returned ${res.status}` }, { status: 502 });
  }

  const { token } = await res.json();
  return Response.json({ token });
}
