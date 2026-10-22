// Push notifications through the Expo Push Service (https://docs.expo.dev/push-notifications/sending-notifications/).

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
// Expo accepts at most 100 messages per request.
const BATCH = 100;

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
  sound: "default";
  threadId?: string;
};

type PushTicket = { status: "ok"; id: string } | { status: "error"; message: string; details?: { error?: string } };

// Sends the messages and returns the tokens Expo reports as no longer registered (the app was deleted or the user signed out elsewhere).
export async function sendPush(messages: PushMessage[]): Promise<string[]> {
  const unregistered: string[] = [];

  for (let start = 0; start < messages.length; start += BATCH) {
    const batch = messages.slice(start, start + BATCH);
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(batch),
    });
    if (!response.ok) throw new Error(`Expo push failed: ${response.status} ${await response.text()}`);

    const { data: tickets } = (await response.json()) as { data: PushTicket[] };
    tickets.forEach((ticket, index) => {
      if (ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered") unregistered.push(batch[index]!.to);
      else if (ticket.status === "error") console.error("push ticket error:", ticket.message);
    });
  }

  return unregistered;
}
