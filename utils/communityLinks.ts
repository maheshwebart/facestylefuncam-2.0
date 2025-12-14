const DEFAULT_DISCORD_INVITE = 'https://discord.gg/facestylefun';
const DEFAULT_DISCORD_WIDGET_ID = '1438107220012437527';
const DEFAULT_DISCORD_SERVER_ID = '1438107220012437527';
const DEFAULT_DISCORD_CHANNEL_ID = '1438107220754694170';

export const getDiscordInviteUrl = (): string => {
  const envValue = (import.meta.env.VITE_DISCORD_INVITE as string | undefined)?.trim();
  return envValue && envValue.length > 0 ? envValue : DEFAULT_DISCORD_INVITE;
};

export const getDiscordWidgetId = (): string => {
  const envValue = (import.meta.env.VITE_DISCORD_WIDGET_ID as string | undefined)?.trim();
  return envValue && envValue.length > 0 ? envValue : DEFAULT_DISCORD_WIDGET_ID;
};

export interface DiscordCrateConfig {
  server: string;
  channel: string;
}

export const getDiscordCrateConfig = (): DiscordCrateConfig | null => {
  const server = (import.meta.env.VITE_DISCORD_SERVER_ID as string | undefined)?.trim() || DEFAULT_DISCORD_SERVER_ID;
  const channel =
    (import.meta.env.VITE_DISCORD_CHANNEL_ID as string | undefined)?.trim() || DEFAULT_DISCORD_CHANNEL_ID;

  if (!server || !channel) {
    return null;
  }

  return { server, channel };
};

export const DISCORD_MESSAGE_POINTS = [
  '🆕 Just launched! Be among the first to join our style community.',
  'Share your transformations and get real-time style tips.',
  'Be a founding member of the FaceStyle Community.',
] as const;
