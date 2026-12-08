Where we are: Q1 added the outbound message to ChatTop, so ChatTop now stores the lines you send. Q2 asks how long ChatTop keeps them, and which time it uses to order them.

**How long ChatTop keeps them:** ChatTop deletes chat messages after thirty days. I recommend the same rule for your sent messages.

ADR 0011 made one exception to the thirty days: moderation actions. A ban never ends. If ChatTop deleted the stored record of a ban, nobody could lift that ban. Your sent messages have no similar need. A sent message has two jobs:

- It shows your line in the timeline.
- It hides the echo. The echo is the copy of your message that YouTube sends back into the chat.

The two jobs end when the chat around the message is deleted at thirty days. ADR 0011's argument does not apply to sent messages, so its exception does not apply either.

**Which time ChatTop uses:** ChatTop uses the time when you typed the message. The timeline orders the message by this time. ChatTop never changes this time, not even when the echo arrives with YouTube's send time. This gives one rule for each kind of item in the store. Your line also stays where you typed it and does not move when YouTube's time arrives.

➡️ My recommendation is yes. ChatTop deletes sent messages after thirty days, the same as chat. It orders each sent message by the time you typed it and never changes that time.

**Do you agree?**