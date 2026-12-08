Where we are: ChatTop now stores the messages you send (outbound messages). Q2 asks if ChatTop deletes them after thirty days, as it deletes chat.

I recommend yes. ChatTop deletes chat after thirty days. ADR 0011 made one exception: moderation actions. A ban is permanent. If ChatTop deletes the ban record, nothing can lift the ban.

An outbound message has no such need. It does two things:
- It shows your line in the timeline.
- It lets ChatTop ignore the copy of your message that YouTube sends back.

The two things stop when ChatTop deletes the chat around the message at thirty days. If we keep outbound messages, we copy the ADR 0011 exception without its reason.

For time, ChatTop uses the instant that you typed the message. The timeline sorts the message by that instant. ChatTop never changes that instant, also when YouTube's copy gives YouTube's send time. This gives two results:
- The store has one rule for each kind of item.
- Your line stays where you typed it. It does not move when YouTube's time arrives.

➡️ Recommended answer: yes. ChatTop deletes outbound messages after thirty days, as it does chat. The timeline sorts each one by the instant you typed it, and ChatTop never changes that instant.

**Q2: Do you agree that ChatTop deletes outbound messages after thirty days and sorts them by the instant you typed them?**