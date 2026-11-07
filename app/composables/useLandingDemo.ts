// The landing's working window and its Günlük özet section share this state: approving in one shows in the other.
// The Talep yönetimi page shows the same window.
export const useLandingDemo = () => {
  const state = useState("landing-demo", landingDemoState).value;

  const toggleApproval = () => {
    state.approved = !state.approved;
    const ticket = state.tickets[0]!;
    if (state.approved) {
      ticket.entries.push({ by: "mehmet", when: "şimdi", text: "Onaylıyorum. Faturayı buraya ekleyin lütfen.", approval: true });
      ticket.time = "şimdi";
      ticket.unread = false;
    } else {
      ticket.entries = ticket.entries.filter((entry) => !("approval" in entry));
      ticket.time = "1 gün";
    }
  };

  return { state, toggleApproval };
};
