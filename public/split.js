// Pure money logic, shared by the browser app and the tests.
// All amounts are integers in cents to avoid floating point drift.
(function (root) {
  // Split `total` cents equally among `ids`; leftover cents go to the first people.
  function equalShares(total, ids) {
    const n = ids.length;
    if (n === 0) return {};
    const base = Math.floor(total / n);
    let rem = total - base * n;
    const shares = {};
    for (const id of ids) {
      shares[id] = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
    }
    return shares;
  }

  // Net balance per person: positive means they are owed money.
  // Settlements are stored as expenses with kind "settlement": payer pays one person.
  function balances(people, expenses) {
    const bal = {};
    for (const p of people) bal[p.id] = 0;
    for (const e of expenses) {
      if (!(e.payer in bal)) bal[e.payer] = 0;
      bal[e.payer] += e.amount;
      for (const [id, share] of Object.entries(e.shares)) {
        if (!(id in bal)) bal[id] = 0;
        bal[id] -= share;
      }
    }
    return bal;
  }

  // Greedy: match the largest debtor with the largest creditor.
  // Produces at most n-1 transfers.
  function settle(bal) {
    const debtors = [];
    const creditors = [];
    for (const [id, v] of Object.entries(bal)) {
      if (v < 0) debtors.push({ id, amt: -v });
      else if (v > 0) creditors.push({ id, amt: v });
    }
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);
    const out = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const pay = Math.min(debtors[i].amt, creditors[j].amt);
      out.push({ from: debtors[i].id, to: creditors[j].id, amount: pay });
      debtors[i].amt -= pay;
      creditors[j].amt -= pay;
      if (debtors[i].amt === 0) i++;
      if (creditors[j].amt === 0) j++;
    }
    return out;
  }

  function toCents(str) {
    const n = Number(str);
    if (!Number.isFinite(n)) return NaN;
    return Math.round(n * 100);
  }

  function fromCents(c) {
    return (c / 100).toFixed(2);
  }

  const api = { equalShares, balances, settle, toCents, fromCents };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Split = api;
})(this);
