import { useContext, useEffect, useState } from "react";
import { MarketplaceDemoContext } from "../../../marketplaceContext";
import {
  DEFAULT_SHOPPING_MODE,
  SHOPPING_MODES,
} from "../shoppingPreferences";
import "./ShoppingPreferencesSection.css";

const OPTIONS = [
  {
    id: SHOPPING_MODES.EVERYDAY,
    title: "Everyday Shopping",
    description: "Affordable products, daily essentials and standard catalogue picks.",
  },
  {
    id: SHOPPING_MODES.PREMIUM,
    title: "Premium Shopping",
    description: "Premium brands and lifestyle products, alongside everyday choices.",
  },
  {
    id: SHOPPING_MODES.LUXURY,
    title: "Luxury Shopping",
    description: "Eligible designer and curated luxury collections, subject to access policy.",
  },
  {
    id: SHOPPING_MODES.ALL,
    title: "Explore Everything",
    description: "Matching products across all collections permitted for your account.",
  },
];

export default function ShoppingPreferencesSection() {
  const marketplace = useContext(MarketplaceDemoContext);
  const savedMode = marketplace.shoppingPreferences?.shoppingMode || DEFAULT_SHOPPING_MODE;
  const [draftMode, setDraftMode] = useState(savedMode);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const isRestricted = marketplace.shoppingPreferences?.accessMode === "RESTRICTED";
  const isActive = marketplace.shoppingPreferences?.eliteMembershipStatus === "ACTIVE";
  const luxuryLocked = isRestricted && !isActive;

  useEffect(() => {
    setDraftMode(savedMode);
  }, [savedMode]);

  async function save(mode = draftMode) {
    setError("");
    setFeedback("");
    try {
      await marketplace.saveShoppingPreference(mode);
      setFeedback("Shopping preferences saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your shopping preferences.");
    }
  }

  return (
    <section className="account-section shopping-preferences-section">
      <div className="account-section-heading">
        <div>
          <span className="eyebrow">Personalise your catalogue</span>
          <h2>Shopping Preferences</h2>
          <p>Choose the collections you want DailyMrt to prioritise. You can change this anytime.</p>
        </div>
      </div>
      {luxuryLocked && <p className="shopping-preferences-notice" role="note">
        Luxury Shopping is restricted by the current access policy.
      </p>}
      {marketplace.shoppingPreferenceError && <p className="auth-feedback" role="alert">{marketplace.shoppingPreferenceError}</p>}
      <fieldset className="shopping-mode-options">
        <legend>Preferred shopping experience</legend>
        {OPTIONS.map((option) => (
          <label className={`shopping-mode-option${draftMode === option.id ? " is-selected" : ""}`} key={option.id}>
            <input
              type="radio"
              name="shopping-mode"
              value={option.id}
              checked={draftMode === option.id}
              disabled={option.id === SHOPPING_MODES.LUXURY && luxuryLocked}
              onChange={() => {
                setDraftMode(option.id);
                setFeedback("");
                setError("");
              }}
            />
            <span><strong>{option.title}</strong><small>{option.description}</small></span>
          </label>
        ))}
      </fieldset>
      <div className="shopping-preferences-actions">
        <button type="button" className="button primary" onClick={() => save()}>Save Preferences</button>
        <button
          type="button"
          className="button secondary"
          disabled={savedMode === DEFAULT_SHOPPING_MODE && draftMode === DEFAULT_SHOPPING_MODE}
          onClick={() => {
            setDraftMode(DEFAULT_SHOPPING_MODE);
            save(DEFAULT_SHOPPING_MODE);
          }}
        >Reset Preferences</button>
      </div>
      {feedback && <p className="auth-otp-success" role="status">{feedback}</p>}
      {error && <p className="auth-feedback" role="alert">{error}</p>}
    </section>
  );
}
