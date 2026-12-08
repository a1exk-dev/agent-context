Where we are: we are designing how the app stores the people who chat. Q2 asks whether one chatter gets one record on each platform, or one record for each channel. The recommended answer is one record for each platform.

**The choice:** The app gives each chatter a key, and the key identifies the chatter's record. There are two options for the key:

- **Option A:** platform + user ID. One chatter has one record on a platform, in every channel.
- **Option B:** platform + channel + user ID. One chatter has a different record in each channel.

**Why the choice is not easy:**

- On YouTube, all IDs are channel IDs, but the login belongs to an account. Thus the channel already has a part in the identity.
- On Twitch, Shared Chat lets two or more broadcasters join their chats. Thus a message in your chat can come from a different broadcaster's channel. That message shows the badges of the other channel. Each message thus has two channels: the channel that you watch and the channel where the message started.
- In version 1.0.0, you own one channel on each platform. Thus the choice changes only the database structure and the Shared Chat messages.

**Recommended answer:** Use Option A. The key is platform + user ID. Each message records the channel, not the chatter's record. On Twitch, each message records the channel that you watch and the channel where the message started. Thus the database still records the channel, as the plan promised, and one chatter does not become two records.

**Question:** Is the identity of a chatter global on each platform (platform + user ID), or different for each channel (platform + channel + user ID)?