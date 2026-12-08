Where we are: we are designing how the project identifies one chatter. Q2 asks if one chatter has one identity on a platform, or one identity in each channel.

**The choice.** The identity key is the set of fields that identifies one chatter. There are two possible keys:

- **Option A, platform-wide:** `(platform, nativeId)`. `nativeId` is the user id that the platform gives. A chatter is one person in all channels on that platform.
- **Option B, per channel:** `(platform, channel, nativeId)`. The same chatter in two channels is two different people.

**Why this is not obvious.** Each platform has a complication:

- **YouTube:** All YouTube user ids are *channel* ids. But your login belongs to an account, not to a channel.
- **Twitch:** Twitch has a feature called Shared Chat. With Shared Chat, a message in your channel can come from a different broadcaster's channel. That message shows the badges of the other channel. Thus each message already has two channels: the channel that you watch, and the channel where the message started.

**When the choice matters.** Version 1.0.0 has one channel that you own on each platform. Thus the choice changes only two things: how the database stores chatters, and how Twitch Shared Chat messages work.

**Recommended answer: Option A.** The key is `(platform, nativeId)`. Each **message** records the channel, not the chatter's identity. On Twitch, a message records two channels: the channel that you watch and the channel where the message started. With this choice, the database still records the channel, as the plan says. And one chatter does not become two people.

Do you agree that one chatter has one identity on each platform, with the key `(platform, nativeId)`?