import { useEffect, useState } from "react";
import { Button } from "../../components/Ui";
import { apiRequest, hasApiSession } from "../../services/api";

function formatCost(value) {
  return Number(value || 0).toFixed(4);
}

function makeSettingsForm(settings) {
  return {
    enabled: settings.enabled,
    dailyLimit: String(settings.dailyLimit),
    dailySpendLimitCredits: String(settings.dailySpendLimitCredits),
    monthlySpendLimitCredits: String(settings.monthlySpendLimitCredits),
    concurrencyLimit: String(settings.concurrencyLimit),
    estimatedCostPerCredit: String(settings.estimatedCostPerCredit),
  };
}

function UsageSummary({ label, usage }) {
  return <section className="panel">
    <h3>{label} usage</h3>
    <p>{usage?.requests || 0} requests · {usage?.credits || 0} provider credits</p>
    <p className="admin-help">Estimated expenditure: {formatCost(usage?.estimatedExpenditure)}</p>
  </section>;
}

export default function VirtualTryOnAnalytics({ onSignOut }) {
  const [analytics, setAnalytics] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    if (!hasApiSession()) {
      setError("This section requires an administrator account with the required backend permissions. Sign in with an authorized Admin or Super Admin account.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    Promise.all([
      apiRequest("/virtual-try-on/admin/analytics", { authenticated: true }),
      apiRequest("/virtual-try-on/admin/settings", { authenticated: true }),
    ])
      .then(([nextAnalytics, settings]) => {
        if (!active) return;
        setAnalytics(nextAnalytics);
        setForm(makeSettingsForm(settings));
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Could not load Virtual Try-On analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(event) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const settings = await apiRequest("/virtual-try-on/admin/settings", {
        method: "PATCH",
        authenticated: true,
        body: {
          enabled: form.enabled,
          dailyLimit: Number(form.dailyLimit),
          dailySpendLimitCredits: Number(form.dailySpendLimitCredits),
          monthlySpendLimitCredits: Number(form.monthlySpendLimitCredits),
          concurrencyLimit: Number(form.concurrencyLimit),
          estimatedCostPerCredit: Number(form.estimatedCostPerCredit),
        },
      });
      setForm(makeSettingsForm(settings));
      setSuccess("Virtual Try-On settings saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save Virtual Try-On settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status">Loading Virtual Try-On analytics…</p>;

  return <div className="admin-stack">
    {error && <section className="panel" role="alert">
      <p className="admin-error">{error}</p>
      {!hasApiSession() && <Button variant="secondary" onClick={onSignOut}>Sign out</Button>}
    </section>}
    {success && <p className="admin-help" role="status">{success}</p>}
    {analytics && <>
      <section className="panel">
        <h2>AI Virtual Try-On analytics</h2>
        <p className="admin-help">Provider mode: <b>{analytics.settings.mode}</b> · API key: <b>{analytics.settings.apiKeyConfigured ? "configured" : "not configured"}</b></p>
      </section>
      <div className="stat-grid">
        {[
          ["Total requests", analytics.totalRequests],
          ["Successful generations", analytics.successfulGenerations],
          ["Failed generations", analytics.failedGenerations],
          ["Credits consumed", analytics.creditsConsumed],
          ["Estimated expenditure", formatCost(analytics.estimatedExpenditure)],
          ["Try-on to purchase", `${(analytics.conversion.rate * 100).toFixed(1)}%`],
        ].map(([label, value]) => <article className="stat-card" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
          <small>Recorded by the backend</small>
        </article>)}
      </div>
      <div className="workspace-grid">
        <UsageSummary label="Daily" usage={analytics.daily} />
        <UsageSummary label="Monthly" usage={analytics.monthly} />
      </div>
      <section className="panel">
        <h2>Most tried products</h2>
        {analytics.popularProducts.length
          ? <div className="admin-table-scroll"><table className="admin-table">
            <thead><tr><th>Product</th><th>Product ID</th><th>Requests</th></tr></thead>
            <tbody>{analytics.popularProducts.map((product) => <tr key={product.productId}>
              <td>{product.productName}</td>
              <td>{product.productId}</td>
              <td>{product.requests}</td>
            </tr>)}</tbody>
          </table></div>
          : <p className="admin-help">No try-on requests have been recorded.</p>}
      </section>
      {form && <section className="panel">
        <h2>Usage and availability</h2>
        <form className="admin-stack" onSubmit={saveSettings}>
          <label className="admin-field">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(event) => setForm((current) => ({ ...current, enabled: event.target.checked }))}
            />
            Enable Virtual Try-On for customers
          </label>
          <div className="admin-inline-form">
            <label className="admin-field">Successful generations per customer per day
              <input type="number" min="0" max="20" required value={form.dailyLimit} onChange={(event) => setForm((current) => ({ ...current, dailyLimit: event.target.value }))} />
            </label>
            <label className="admin-field">Daily provider credit limit
              <input type="number" min="1" max="500" required value={form.dailySpendLimitCredits} onChange={(event) => setForm((current) => ({ ...current, dailySpendLimitCredits: event.target.value }))} />
            </label>
            <label className="admin-field">Monthly provider credit limit
              <input type="number" min="1" max="5000" required value={form.monthlySpendLimitCredits} onChange={(event) => setForm((current) => ({ ...current, monthlySpendLimitCredits: event.target.value }))} />
            </label>
            <label className="admin-field">Concurrent provider requests
              <input type="number" min="1" max="6" required value={form.concurrencyLimit} onChange={(event) => setForm((current) => ({ ...current, concurrencyLimit: event.target.value }))} />
            </label>
            <label className="admin-field">Estimated cost per credit (billing currency)
              <input type="number" min="0" step="0.0001" max="1000000" required value={form.estimatedCostPerCredit} onChange={(event) => setForm((current) => ({ ...current, estimatedCostPerCredit: event.target.value }))} />
            </label>
          </div>
          <p className="admin-help">Try-On Max fast at 1k resolution uses one provider credit per successful image. Set the estimate to match your FASHN billing currency; it is not read from the provider account.</p>
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save Virtual Try-On settings"}</Button>
        </form>
      </section>}
    </>}
  </div>;
}
