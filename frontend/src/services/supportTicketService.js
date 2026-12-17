const STORAGE_KEY = "genbazaar:support-tickets";

const demoTickets = [];

function readTickets() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demoTickets));
      return [...demoTickets];
    }
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [...demoTickets];
  } catch {
    return [...demoTickets];
  }
}

function writeTickets(tickets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

export const supportTicketService = {
  getTickets(customerId) {
    const tickets = readTickets();
    return customerId ? tickets.filter((ticket) => !ticket.customerId || ticket.customerId === customerId) : tickets;
  },
  createTicket(ticket) {
    const tickets = readTickets();
    const id = `GBT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const created = {
      ...ticket,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "Open",
      response: "",
      demo: true,
    };
    writeTickets([created, ...tickets]);
    return created;
  },
  updateTicket(id, updates) {
    const tickets = readTickets();
    const index = tickets.findIndex((ticket) => ticket.id === id);
    if (index === -1) throw new Error("Support ticket not found.");
    tickets[index] = { ...tickets[index], ...updates, updatedAt: new Date().toISOString() };
    writeTickets(tickets);
    return { ...tickets[index] };
  },
};
